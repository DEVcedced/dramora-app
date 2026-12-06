import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, private" };

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";
  if (!accessToken || accessToken.length > 8192) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: noStore });
  }

  let body: { episodeId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStore });
  }

  const episodeId = typeof body.episodeId === "string" ? body.episodeId.trim() : "";
  if (!episodeId || episodeId.length > 120) {
    return NextResponse.json({ error: "A valid episode ID is required." }, { status: 400, headers: noStore });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_STREAM_API_TOKEN;

  if (!supabaseUrl || !publishableKey || !secretKey || !accountId || !apiToken) {
    return NextResponse.json({ error: "Secure video playback is not configured on the server." }, { status: 503, headers: noStore });
  }

  const authClient = createSupabaseClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Your session is invalid or expired. Sign in again." }, { status: 401, headers: noStore });
  }

  const adminClient = createSupabaseClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: episode, error: episodeError } = await adminClient
    .from("episodes")
    .select("id,is_published,drama:dramas!inner(is_published)")
    .eq("id", episodeId)
    .maybeSingle();

  if (episodeError || !episode) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404, headers: noStore });
  }

  const drama = Array.isArray(episode.drama) ? episode.drama[0] : episode.drama;
  const { data: membership } = await adminClient
    .from("admin_users")
    .select("user_id")
    .eq("user_id", authData.user.id)
    .maybeSingle();

  if ((!episode.is_published || !drama?.is_published) && !membership) {
    return NextResponse.json({ error: "This episode is not available." }, { status: 404, headers: noStore });
  }

  const { data: media, error: mediaError } = await adminClient
    .from("episode_media")
    .select("cloudflare_video_uid,status")
    .eq("episode_id", episodeId)
    .maybeSingle();

  if (mediaError || !media || media.status !== "ready") {
    return NextResponse.json({ error: "This episode is not ready for playback yet." }, { status: 409, headers: noStore });
  }

  const tokenResponse = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/${media.cloudflare_video_uid}/token`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
      cache: "no-store",
    },
  );

  const tokenData = await tokenResponse.json().catch(() => null) as
    | { success?: boolean; errors?: Array<{ message?: string }>; result?: { token?: string } }
    | null;

  if (!tokenResponse.ok || !tokenData?.success || !tokenData.result?.token) {
    console.error("Cloudflare Stream playback token request failed:", tokenData?.errors);
    return NextResponse.json({ error: "Unable to authorize video playback." }, { status: 502, headers: noStore });
  }

  return NextResponse.json(
    {
      playbackUrl: `https://videodelivery.net/${tokenData.result.token}/manifest/video.m3u8`,
      expiresInSeconds: 3600,
    },
    { headers: noStore },
  );
}
