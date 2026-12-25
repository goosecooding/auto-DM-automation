// The only file you edit day to day. One block = one giveaway.
export const automations = [
  {
    id: "book", // unique, no spaces. Travels inside the DM buttons
    keywords: ["كتاب", "book"],
    media: [], // [] = every video. Or put reel ids here (npm run reels)
    link: "https://example.com/CHANGE-ME",
    linkText: "يعطيك الصحة على الفولو 🔥 هذا الرابط تاعك:",
    linkButton: "افتح الرابط",
  },
];

export const messages = {
  // Public replies under the comment, picked at random
  publicReplies: [
    "بعثتلك في الخاص 📩",
    "شوف الـ DM تاعك 🔥",
    "راهي عندك في الخاص، شوف حتى الـ message requests 👀",
  ],

  // DM 1, right after the comment. {keyword} is filled in for you
  opening: "سلام 👋 الرابط واجد! اضغط الزر باش نبعثهولك.\n\nما بانلكش الزر؟ اكتبلي هنا: {keyword}",
  openingButton: "ابعثلي الرابط",

  // DM 2, only for people who don't follow yet
  askFollow: "باقي خطوة وحدة 🙏 دير فولو للحساب، ومن بعد اضغط «درت فولو» ونبعثلك الرابط ديركت.",
  profileButton: "افتح الحساب",
  followedButton: "درت فولو ✅",

  // Instagram couldn't tell us whether they follow
  cantCheck: "ما قدرتش نتأكد من الفولو. اكتبلي هنا: {keyword} ونعاود نشوف.",
};
