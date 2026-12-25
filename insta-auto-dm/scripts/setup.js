import { messages as m } from "../messages.js";
import { getResources } from "../lib/resources.js";
import { isExactly } from "../lib/match.js";
import { ig, accountId } from "../lib/instagram.js";

const commands = {
  async check() {
    const bad = [];
    for (const k of ["IG_APP_SECRET", "IG_ACCESS_TOKEN", "IG_USER_ID", "VERIFY_TOKEN", "SHEET_CSV_URL"]) if (!process.env[k]) bad.push(`${k} is empty in .env`);
    for (const t of [m.openingButton, m.linkButton, m.profileButton]) if (t.length > 20) bad.push(`button over 20 characters: ${t}`);
    if (process.env.SHEET_CSV_URL) {
      try {
        const rows = await getResources();
        console.log(`Sheet works, ${rows.length} resource(s) ready:`);
        for (const r of rows) console.log(`  ${r.keywords.join(" / ")} -> ${r.link}`);
        if (!rows.length) bad.push("the sheet has no complete row yet (keyword + real link)");
        for (const [n, r] of rows.entries()) {
          for (const k of r.keywords) if (rows.slice(0, n).some((x) => isExactly(k, x.keywords))) bad.push(`"${k}" is used twice: only the first row will be sent`);
          if ((r.message || m.defaultLinkText).length + m.followNote.length > 630) bad.push(`message too long for "${r.keywords[0]}"`);
        }
      } catch (e) { bad.push(e.message); }
    }
    if (process.env.IG_ACCESS_TOKEN && process.env.IG_USER_ID) {
      try { console.log(`Token works: @${(await ig(`/${accountId()}?fields=username`)).username}`); } catch (e) { bad.push(e.message); }
    }
    console.log(bad.length ? "Fix these:\n- " + bad.join("\n- ") : "All good.");
    process.exitCode = bad.length ? 1 : 0;
  },
  async subscribe() {
    console.log(await ig(`/${accountId()}/subscribed_apps?subscribed_fields=comments,messages,messaging_postbacks`, { method: "POST" }));
  },
};
await commands[process.argv[2]]();
