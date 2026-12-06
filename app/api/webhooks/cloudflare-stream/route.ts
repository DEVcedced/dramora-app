import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function verifySignature(rawBody: string, header: string, secret: string) {
  const fields = Object.fromEntries(header.split(",").map((part) => {
    const separator = part.indexOf("=");
    return separator > -1 ? [part.slice(0, separator).trim(), part.slice(separator + 1).trim()] : ["", ""];
  }));
  const timestamp = fields.time;
  const signature = fields.sig1;
  if (!timestamp || !signature || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const actualBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

export async function POST(request: Request) {
  const secret = process.env.CLOUDFLARE_STREAM_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });

  const rawBody = await request.text();
  const signature = request.headers.get("Webhook-Signature") ?? "";
  if (!verifySignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: {
    uid?: string;
    readyToStream?: boolean;
    status?: { state?: string; errorReasonText?: string };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  if (!payload.uid) return NextResponse.json({ received: true });
  const state = payload.readyToStream
    ? "ready"
    : payload.status?.state === "error"
      ? "error"
      : "uploaded";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !secretKey) {
    console.error("Supabase server secret is missing; Stream webhook cannot update media.");
    return NextResponse.json({ error: "Webhook database access is not configured." }, { status: 503 });
  }
  const supabase = createSupabaseClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await supabase
    .from("episode_media")
    .update({ status: state })
    .eq("cloudflare_video_uid", payload.uid);

  if (error) {
    console.error("Cloudflare Stream webhook database update failed:", error.message);
    return NextResponse.json({ error: "Unable to update media status." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
