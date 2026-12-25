import { createHmac, timingSafeEqual } from "node:crypto";
import { onComment, onMessage } from "../lib/flow.js";

// Meta calls this once to check the URL is yours.
export async function GET(request) {
  const q = new URL(request.url, "http://localhost").searchParams;
  const ok = process.env.VERIFY_TOKEN && q.get("hub.verify_token") === process.env.VERIFY_TOKEN;
  return ok ? new Response(q.get("hub.challenge")) : new Response("Forbidden", { status: 403 });
}

// Only Meta knows the app secret, so only Meta can produce this signature.
function signedByMeta(raw, header) {
  if (!process.env.IG_APP_SECRET || !header) return false;
  const want = Buffer.from("sha256=" + createHmac("sha256", process.env.IG_APP_SECRET).update(raw).digest("hex"));
  const got = Buffer.from(header);
  return want.length === got.length && timingSafeEqual(want, got);
}

export async function POST(request) {
  const raw = Buffer.from(await request.arrayBuffer());
  if (!signedByMeta(raw, request.headers.get("x-hub-signature-256"))) {
    return new Response("Bad signature", { status: 401 });
  }

  const jobs = [];
  for (const entry of JSON.parse(raw).entry ?? []) {
    for (const c of entry.changes ?? []) if (c.field === "comments") jobs.push(onComment(c.value, entry.id));
    for (const e of entry.messaging ?? []) jobs.push(onMessage(e));
  }
  for (const r of await Promise.allSettled(jobs)) {
    if (r.status === "rejected") console.error("event failed:", r.reason.message);
  }
  return new Response("ok"); // always 200, otherwise Meta resends everything
}
