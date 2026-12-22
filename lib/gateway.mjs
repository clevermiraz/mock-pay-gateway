import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// shortcut: the fallback secret is public, so anyone can forge a token; set GATEWAY_SECRET on Vercel.
const SECRET = process.env.GATEWAY_SECRET || "demo-only-secret";
const mac = (s) => createHmac("sha256", SECRET).update(s).digest("base64url");
export const md5 = (s) => createHash("md5").update(s).digest("hex");

// No database: the session key and val_id are signed tokens that carry their own data.
// shortcut: a session can be paid more than once, add storage if a demo needs "already paid".
export function sign(type, data, ttlSec = 0) {
  const e = ttlSec ? Math.floor(Date.now() / 1000) + ttlSec : 0;
  const body = Buffer.from(JSON.stringify({ t: type, d: data, e })).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function verify(type, token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    if (p.t !== type || (p.e && p.e < Date.now() / 1000)) return null;
    return p.d;
  } catch {
    return null;
  }
}

export function isHttpUrl(u) {
  try {
    return ["http:", "https:"].includes(new URL(u).protocol);
  } catch {
    return false;
  }
}

// The same hash as SSLCommerz: md5 of the sorted "key=value" pairs plus md5(store password).
export function verifySign(fields, storePasswd) {
  const data = { ...fields, store_passwd: md5(storePasswd) };
  const text = Object.keys(data).sort().map((k) => `${k}=${data[k]}`).join("&");
  return md5(text);
}

// The fields the gateway posts to the success / fail / cancel URL and to the IPN URL.
export function buildResult(session, outcome, method, storePasswd) {
  const status = { success: "VALID", failed: "FAILED", cancel: "CANCELLED" }[outcome];
  const f = {
    tran_id: session.tran_id,
    status,
    amount: session.total_amount,
    currency: session.currency,
    currency_type: session.currency,
    currency_amount: session.total_amount,
    tran_date: new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 19).replace("T", " "), // Dhaka time
    store_id: session.store_id,
    card_type: method?.card_type || "",
    card_no: method?.card_no || "",
    card_brand: method?.card_brand || "",
    card_issuer: method ? "Demo Bank" : "",
    card_issuer_country: method ? "Bangladesh" : "",
    bank_tran_id: outcome === "cancel" ? "" : randomBytes(8).toString("hex"),
    error: outcome === "failed" ? "Transaction declined (demo)" : outcome === "cancel" ? "Cancelled by the customer (demo)" : "",
    value_a: session.value_a || "",
    value_b: session.value_b || "",
    value_c: session.value_c || "",
    value_d: session.value_d || "",
  };
  if (outcome === "success") {
    f.store_amount = (Number(session.total_amount) * 0.975).toFixed(2);
    f.risk_level = "0";
    f.risk_title = "Safe";
    f.val_id = sign("v", f);
  }
  // The hash covers only the keys named in verify_key, so compute it before adding the two verify fields.
  return { ...f, verify_sign: verifySign(f, storePasswd), verify_key: Object.keys(f).join(",") };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{font:16px system-ui,sans-serif;margin:2rem auto;max-width:720px;padding:0 1rem;color:#1f2937}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d1d5db;padding:6px 8px;text-align:left;word-break:break-all;vertical-align:top}</style></head><body>${body}</body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

// A page that posts the result to the merchant URL from the browser, as SSLCommerz does.
export function autoPost(url, fields) {
  const inputs = Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join("");
  return page("Returning to the merchant", `<p>Returning to the merchant…</p><form id="f" method="post" action="${esc(url)}">${inputs}<noscript><button>Continue</button></noscript></form><script>document.getElementById("f").submit()</script>`);
}

export function table(fields) {
  return `<table>${Object.entries(fields).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>`;
}

export function origin(req) {
  const h = req.headers;
  return `${h.get("x-forwarded-proto") || "http"}://${h.get("x-forwarded-host") || h.get("host")}`;
}

export async function formFields(req) {
  const out = {};
  for (const [k, v] of await req.formData()) out[k] = String(v);
  return out;
}
