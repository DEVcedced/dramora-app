import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/studio/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { supabase, user, isAdmin } = await getAdminContext();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!isAdmin) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_STREAM_API_TOKEN;
  if (!accountId || !apiToken) {
    return NextResponse.json({ error: "Cloudflare Stream is not configured on the server yet." }, { status: 503 });
  }

  let body: { episodeId?: unknown; maxDurationSeconds?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const episodeId = typeof body.episodeId === "string" ? body.episodeId.trim() : "";
  const maxDurationSeconds = Number(body.maxDurationSeconds ?? 7200);
  if (!episodeId || episodeId.length > 120 || !Number.isInteger(maxDurationSeconds) || maxDurationSeconds < 1 || maxDurationSeconds > 86400) {
    return NextResponse.json({ error: "Provide a valid episode and duration (1–86400 seconds)." }, { status: 400 });
  }

  const { data: episode, error: episodeError } = await supabase
    .from("episodes")
    .select("id,title,drama_id")
    .eq("id", episodeId)
    .maybeSingle();
  if (episodeError || !episode) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }

  const cloudflareResponse = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/direct_upload`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        maxDurationSeconds,
        requireSignedURLs: true,
        meta: { episodeId, dramaId: episode.drama_id, title: episode.title },
      }),
      cache: "no-store",
    },
  );

  const cloudflareData = await cloudflareResponse.json().catch(() => null) as
    | { success?: boolean; errors?: Array<{ message?: string }>; result?: { uid?: string; uploadURL?: string } }
    | null;

  if (!cloudflareResponse.ok || !cloudflareData?.success || !cloudflareData.result?.uid || !cloudflareData.result.uploadURL) {
    console.error("Cloudflare Stream upload URL creation failed:", cloudflareData?.errors);
    return NextResponse.json({ error: "Cloudflare could not create an upload URL. Check the Stream API token and account permissions." }, { status: 502 });
  }

  const { error: saveError } = await supabase
    .from("episode_media")
    .upsert({
      episode_id: episodeId,
      cloudflare_video_uid: cloudflareData.result.uid,
      status: "upload_created",
    }, { onConflict: "episode_id" });

  if (saveError) {
    console.error("Unable to save episode media record:", saveError.message);
    return NextResponse.json({ error: "The upload was created, but its media record could not be saved. Contact the administrator before retrying." }, { status: 500 });
  }

  return NextResponse.json({
    uploadUrl: cloudflareData.result.uploadURL,
    videoUid: cloudflareData.result.uid,
  }, { headers: { "Cache-Control": "no-store" } });
}
