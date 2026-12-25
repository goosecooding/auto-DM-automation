import { messages as m } from "../messages.js";
import { getResources } from "./resources.js";
import { ig, accountId, send, withButtons, tap, open } from "./instagram.js";
import { inComment, isExactly } from "./match.js";

const fill = (text, a) => text.replaceAll("{keyword}", a.keywords[0]);
// The button remembers the reel and the keyword, so the right row is found later
const payloadFor = (reel, a) => `LINK:${reel}:${a.keywords[0]}`;

const reelCodes = new Map(); // comments give a media id, the sheet has links with a short code
async function reelCode(mediaId) {
  if (!reelCodes.has(mediaId)) reelCodes.set(mediaId, (await ig(`/${mediaId}?fields=shortcode`)).shortcode);
  return reelCodes.get(mediaId);
}

let me; // cached while the server instance is warm
const getMe = async () => (me ??= await ig(`/${accountId()}?fields=username`));

/** Someone commented. */
export async function onComment(comment, entryId) {
  if (!comment.text || [entryId, accountId()].includes(comment.from?.id) || comment.from?.self_ig_scoped_id) return;
  const matches = (await getResources()).filter((x) => x.reels.length && inComment(comment.text, x.keywords));
  const mediaId = comment.media?.original_media_id ?? comment.media?.id; // original = the reel behind a boosted post
  if (!matches.length || !mediaId) return;
  const reel = await reelCode(mediaId);
  const a = matches.find((x) => x.reels.includes(reel));
  if (!a) return; // right keyword, wrong reel

  // DM first: Instagram allows one private reply per comment, so if Meta
  // delivers the same event twice this throws and we don't reply twice in public.
  await send({ comment_id: comment.id }, withButtons(fill(m.opening, a), [tap(m.openingButton, payloadFor(reel, a))]));

  const text = m.publicReplies[Math.floor(Math.random() * m.publicReplies.length)];
  if (text) await ig(`/${comment.id}/replies`, { method: "POST", body: { message: text } });
}

/** Someone tapped a button or typed the keyword in the DM. */
export async function onMessage(event) {
  if (event.message?.is_echo || event.message?.is_self) return;
  const payload = event.postback?.payload;
  const [, reel, tapped] = payload?.match(/^LINK:([\w-]+):(.+)$/) ?? [];
  const word = tapped ?? event.message?.text;
  if (!word) return;
  // Typed instead of tapped? We don't know the reel, so the newest row wins
  const a = (await getResources()).findLast(
    (x) => isExactly(word, x.keywords) && (reel ? x.reels.includes(reel) : x.reels.length),
  );
  if (a) await deliver(event.sender.id, a);
  else if (payload) console.error(`no row in the sheet for "${word}" anymore`);
}

/** Everyone gets the link. People who don't follow yet also get a friendly invitation. */
async function deliver(userId, a) {
  let text = a.message || m.defaultLinkText;
  const buttons = [open(m.linkButton, a.link)];
  try {
    const { is_user_follow_business: follows } = await ig(`/${userId}?fields=is_user_follow_business`);
    if (follows === false) {
      const { username } = await getMe();
      text += `\n\n${m.followNote}`;
      buttons.push(open(m.profileButton, `https://www.instagram.com/${username}/`));
    }
  } catch (err) {
    console.error("follow check failed, sending the link anyway:", err.message);
  }
  await send({ id: userId }, withButtons(text, buttons));
}
