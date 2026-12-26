// The texts people see. Your resources are NOT here: they live in your Google Sheet.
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

  // DM 2. Used when the "message" cell in the sheet is empty
  defaultLinkText: "تفضل، هذا الرابط تاعك 🎁",
  linkButton: "افتح الرابط",

  // Added under the link, only for people who don't follow yet.
  // Keep it an invitation. Never "follow first" or "follow to get it".
  followNote: "نشاركو دايما محتوى جديد باش تتعلم وتطور روحك في البرمجة 🚀\n\nإذا عجبك المحتوى، دير فولو باش ما يفوتك والو 🙏",
  profileButton: "شوف الحساب",
};
