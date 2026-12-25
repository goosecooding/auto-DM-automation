// Reads your Google Sheet (published as CSV). Row 1 is the header, then:
// keyword(s) | link | message (optional) | reel link (empty = off)
const FRESH_MS = 60_000;
let cache = { rows: null, at: 0 };

function parseCsv(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const row = rows.at(-1);
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else if (c === '"') quoted = false;
      else row[row.length - 1] += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows;
}

// instagram.com/reel/ABC123/?igsh=... -> ABC123. Share links (/share/...) hide the real code.
const REEL = /instagram\.com\/(?:(?!share\/)[\w.]+\/)?(?:reels?|p|tv)\/([\w-]+)/g;

export function toResources(csv) {
  if (/^\s*</.test(csv)) throw new Error("that link is a web page, not a CSV. Publish the sheet as CSV");
  return parseCsv(csv).slice(1)
    .map(([keyword = "", link = "", message = "", reel = ""]) => ({
      keywords: keyword.split(/[,،]/).map((k) => k.trim()).filter(Boolean),
      link: link.trim(),
      message: message.trim(),
      reels: [...reel.matchAll(REEL)].map((m) => m[1]),
      reelCell: reel.trim(),
    }))
    // Half-written rows are skipped, so you can edit the sheet while it's live
    .filter((r) => r.keywords.length && /^https?:\/\/\S+$/.test(r.link) && !r.link.includes("CHANGE-ME"));
}

export async function getResources() {
  if (cache.rows && Date.now() - cache.at < FRESH_MS) return cache.rows;
  try {
    const res = await fetch(process.env.SHEET_CSV_URL, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`Google answered ${res.status}`);
    cache = { rows: toResources(await res.text()), at: Date.now() };
  } catch (err) {
    if (!cache.rows) throw new Error(`can't read the sheet: ${err.message}`);
    console.error("sheet unavailable, using the last copy:", err.message);
  }
  return cache.rows;
}
export const forgetSheet = () => (cache = { rows: null, at: 0 }); // for the tests
