// "الكِتاب!!" and "كتاب" should count as the same word.
const clean = (s) =>
  s.normalize("NFKC").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // harakat, tatweel
    .replace(/[أإآ]/g, "ا")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const bare = (w) => (w.startsWith("ال") && w.length > 4 ? w.slice(2) : w);
const norm = (s) => clean(s).split(" ").map(bare).join(" ");

/** Comments: the keyword can sit anywhere, but as a whole word. */
export const inComment = (text, keywords) =>
  keywords.some((k) => ` ${norm(text)} `.includes(` ${norm(k)} `));

/** DMs: the message must be ONLY the keyword, so normal chats never trigger it. */
export const isExactly = (text, keywords) =>
  keywords.some((k) => norm(text) === norm(k));
