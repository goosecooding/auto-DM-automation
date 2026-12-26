import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
Object.assign(process.env, { IG_APP_SECRET: "s3cret", IG_ACCESS_TOKEN: "tok", VERIFY_TOKEN: "vt", IG_USER_ID: "ME", SHEET_CSV_URL: "https://sheet.test/csv" });
const { GET, POST } = await import("../api/webhook.js");
const { messages } = await import("../messages.js");
const { forgetSheet } = await import("../lib/resources.js");
const LINK = "https://drive.test/roadmap";
const REEL = "https://www.instagram.com/reel/ABC/?igsh=x";
const SHEET = `keyword,link,message,reel\r\n"roadmap, رودماب",${LINK},"Here, ""enjoy""",${REEL}\r\ncode،كود,https://github.test/code,,${REEL}\r\nunfinished,,\r\nroadmap,https://other.test/reel2,,https://www.instagram.com/p/XYZ/\r\noff,https://off.test,,\r\n`;

let calls, follows, dmFails, sheet;
beforeEach(() => { calls = []; follows = false; dmFails = false; sheet = SHEET; forgetSheet(); console.error = () => {}; });
globalThis.fetch = async (url, o) => {
  if (url === process.env.SHEET_CSV_URL) return sheet ? new Response(sheet) : new Response("", { status: 500 });
  const c = { path: url.replace("https://graph.facebook.com/v25.0", ""), method: o.method, body: o.body && JSON.parse(o.body) };
  calls.push(c);
  const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s });
  if (c.path.startsWith("/ME?")) return json({ username: "tester" });
  if (c.path.includes("fields=shortcode")) return json({ shortcode: { "/M2": "XYZ", "/M3": "NOPE" }[c.path.slice(0, 3)] ?? "ABC" });
  if (c.path.includes("is_user_follow_business")) return follows === "error" ? json({ error: { message: "consent" } }, 400) : json({ is_user_follow_business: follows });
  if (dmFails && c.path === "/ME/messages") return json({ error: { message: "already replied" } }, 400);
  return json({ id: "1" });
};
const post = (entry, secret = "s3cret") => {
  const body = JSON.stringify({ object: "instagram", entry: [{ id: "ME", ...entry }] });
  return POST(new Request("http://x/api/webhook", { method: "POST", body, headers: { "x-hub-signature-256": "sha256=" + createHmac("sha256", secret).update(body).digest("hex") } }));
};
const comment = (text, from = "U1", media = "M1") => post({ changes: [{ field: "comments", value: { id: "C1", text, from: { id: from }, media: { id: media } } }] });
const dm = (e) => post({ messaging: [{ sender: { id: "U1" }, ...e }] });
const press = () => dm({ postback: { payload: "LINK:ABC:roadmap" } });
const NOTE = JSON.stringify(messages.followNote).slice(1, -1); // as it appears inside sent()
const sent = () => JSON.stringify(calls.filter((c) => c.path === "/ME/messages"));
const paths = () => calls.map((c) => c.path).filter((p) => !p.includes("shortcode"));

test("Meta handshake", async () => {
  assert.equal(await (await GET(new Request("http://x/?hub.verify_token=vt&hub.challenge=42"))).text(), "42");
  assert.equal((await GET(new Request("http://x/?hub.verify_token=no&hub.challenge=42"))).status, 403);
});
test("fake requests are rejected", async () => {
  assert.equal((await post({}, "wrong")).status, 401);
  assert.equal(calls.length, 0);
});
test("comment gets one DM and one public reply, without the link", async () => {
  await comment("نحب الرودماب!! 🔥");
  assert.deepEqual(paths(), ["/ME/messages", "/C1/replies"]);
  assert.equal(calls.find((c) => c.path === "/ME/messages").body.recipient.comment_id, "C1");
  assert.ok(!sent().includes(LINK));
});
test("unrelated words and my own comments do nothing", async () => {
  await comment("roadmaps رود"); await comment("roadmap", "ME");
  assert.equal(calls.length, 0);
});
test("same comment delivered twice: no second public reply", async () => {
  dmFails = true; await comment("ROADMAP");
  assert.deepEqual(paths(), ["/ME/messages"]);
});
test("not following: gets the link, then the follow note in a second DM", async () => {
  await press();
  const dms = calls.filter((c) => c.path === "/ME/messages").map((c) => JSON.stringify(c.body));
  assert.equal(dms.length, 2);
  assert.ok(dms[0].includes(LINK) && !dms[0].includes(NOTE));
  assert.ok(dms[1].includes(NOTE) && dms[1].includes("instagram.com/tester"));
});
test("already following: link only, no follow note", async () => {
  follows = true; await press();
  assert.ok(sent().includes(LINK) && !sent().includes(NOTE));
});
test("follow check fails: the link still goes out", async () => {
  follows = "error"; await press();
  assert.ok(sent().includes(LINK) && !sent().includes(NOTE));
});
test("typing the keyword works, normal chat and echoes are ignored", async () => {
  follows = true;
  await dm({ message: { text: "your roadmap video was great" } });
  await dm({ message: { text: "roadmap", is_echo: true } });
  assert.equal(calls.length, 0);
  await dm({ message: { text: "Roadmap" } }); // typed, so no reel: the newest row wins
  assert.ok(sent().includes("https://other.test/reel2"));
});
test("each keyword sends its own link, with the default text when the cell is empty", async () => {
  await dm({ message: { text: "كود" } });
  assert.ok(sent().includes("https://github.test/code") && !sent().includes(LINK) && sent().includes(messages.defaultLinkText));
});
test("changing the sheet changes the link, without touching the code", async () => {
  await press(); assert.ok(sent().includes(LINK));
  calls = []; sheet = SHEET.replace(LINK, "https://new.test/v2"); forgetSheet();
  await press(); assert.ok(sent().includes("https://new.test/v2"));
});
test("unfinished rows are ignored, and a broken sheet sends nothing wrong", async () => {
  await comment("unfinished"); assert.equal(calls.length, 0);
  sheet = null; forgetSheet();
  assert.equal((await comment("roadmap")).status, 200); assert.equal(calls.length, 0);
});
test("same keyword on two reels: each reel's button sends its own link", async () => {
  await comment("roadmap", "U1", "M2");
  const payload = calls.find((c) => c.path === "/ME/messages").body.message.attachment.payload.buttons[0].payload;
  assert.equal(payload, "LINK:XYZ:roadmap");
  calls = []; await dm({ postback: { payload } });
  assert.ok(sent().includes("https://other.test/reel2") && !sent().includes(LINK));
});
test("keyword on a reel not in the sheet, or a row with no reel, does nothing", async () => {
  await comment("roadmap", "U1", "M3"); await comment("off"); await dm({ message: { text: "off" } });
  assert.ok(!calls.some((c) => c.path === "/ME/messages"));
});
