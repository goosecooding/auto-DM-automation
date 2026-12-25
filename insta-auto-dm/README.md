# Insta auto DM

Comment keyword -> DM with a button -> link.
Everyone gets the link. People who don't follow yet also see a friendly invitation to follow.

**Staying inside Meta's rules:** don't make a follow a condition for the link, and don't sell
digital products in the DMs. Turn off other comment-to-DM tools on the same account.

## 1. Your resources: a Google Sheet
1. Create a Google Sheet and import `sheet-template.csv` (File > Import).
2. One row per resource: `keyword`, `link`, `message` (optional), `reel` (the reel link; empty = that row is off). Several keywords? Separate them with commas.
3. File > Share > Publish to web > pick the sheet > **CSV** > Publish. That link is your `SHEET_CSV_URL`.

New reel = new row. No code, no redeploy. Google can take a few minutes to publish a change.
Use a different keyword for each resource, and keep old rows so old reels keep working.
Anyone with the CSV link can read the sheet, so put nothing private in it.

The DM texts are in `messages.js` (changing those does need a redeploy).

## 2. Set up the Meta app
1. Your Instagram must be a Creator or Business account.
2. In your Meta app: **Use cases > Instagram API > API setup with Unified login** (needs a business portfolio).
3. Give your Instagram account the Instagram Tester role, then generate a token in **2. Generate access tokens**.
   It needs `instagram_basic`, `instagram_manage_comments` and `instagram_manage_messages`.
4. Copy `.env.example` to `.env` and fill in the 5 values.
5. Run `npm run check`.

Never commit `.env` or show it in a video.

## 3. Deploy
1. Push to GitHub, import into Vercel, and add the same 5 variables in the project settings.
2. In Meta's webhook settings:
   - Callback URL: `https://YOUR-APP.vercel.app/api/webhook`
   - Verify token: your `VERIFY_TOKEN`
   - Fields: `comments`, `messages`, `messaging_postbacks`
3. Run `npm run subscribe`.
4. Set the privacy policy URL to `https://YOUR-APP.vercel.app/privacy.html`, then switch the app to **Live**.

## 4. Test
Comment from a second account that does not follow you and has no role on the Meta app.
Nothing arrives? Check the Vercel logs, then Meta's access level: its webhook docs ask for
**Advanced Access** (App Review) for comments.

## Upkeep
`npm run check` shows which resources the app can see. `npm test` runs the tests without touching Instagram.
