const BASE = "https://graph.facebook.com/v25.0";

export const accountId = () => process.env.IG_USER_ID;

export async function ig(path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.IG_ACCESS_TOKEN}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(`Instagram ${res.status}: ${data.error?.message ?? "unknown error"}`);
  }
  return data;
}

export const send = (recipient, message) =>
  ig(`/${accountId()}/messages`, { method: "POST", body: { recipient, message } });

export const withButtons = (text, buttons) => ({
  attachment: { type: "template", payload: { template_type: "button", text, buttons } },
});
export const tap = (title, payload) => ({ type: "postback", title, payload });
export const open = (title, url) => ({ type: "web_url", title, url });
