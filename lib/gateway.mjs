import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { METHODS } from "./methods.mjs";
import { deflateRawSync, inflateRawSync } from "node:zlib";

// shortcut: the fallback secret is public, so anyone can forge a token; set GATEWAY_SECRET on Vercel.
const SECRET = process.env.GATEWAY_SECRET || "demo-only-secret";
// 128 bits of the HMAC (22 characters) is enough for a demo and keeps the token short.
const mac = (s) => createHmac("sha256", SECRET).update(s).digest("base64url").slice(0, 22);
export const md5 = (s) => createHash("md5").update(s).digest("hex");

// Text that most tokens contain. deflate copies from it, so the tokens get much shorter.
// A change here makes every earlier session key and val_id invalid.
const dictionary = Buffer.from(
  '/payments/sslcommerz/payment/success/fail/cancel/ipn/callback/api/v1/' +
  '"card_brand":"MOBILEBANKING","card_brand":"IB","card_brand":"VISA","card_type":"BKASH-BKash","card_type":"NAGAD-Nagad","card_no":"411111XXXXXX1111",' +
  '"tran_date":"2026-","card_issuer":"Demo Bank","card_issuer_country":"Bangladesh","bank_tran_id":"","error":"","value_a":"","value_b":"","value_c":"","value_d":"","store_amount":"","risk_level":"0","risk_title":"Safe"},"e":0}' +
  '","status":"VALID","amount":".00","currency":"BDT","currency_type":"BDT","currency_amount":"' +
  '{"t":"v","d":{"tran_id":"' +
  '","product_name":"","value_a":""},"e":17' +
  '{"t":"s","d":{"store_id":"","total_amount":".00","currency":"BDT","tran_id":"","success_url":"https://","fail_url":"https://","cancel_url":"https://","ipn_url":"https://',
);

// No database: the session key is a signed token that carries its own data, compressed.
// shortcut: a session can be paid more than once, add storage if a demo needs "already paid".
export function sign(type, data, ttlSec = 0) {
  const e = ttlSec ? Math.floor(Date.now() / 1000) + ttlSec : 0;
  const body = deflateRawSync(JSON.stringify({ t: type, d: data, e }), { level: 9, dictionary }).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function verify(type, token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    // The signature is checked first, so only data that this gateway compressed is inflated.
    const p = JSON.parse(inflateRawSync(Buffer.from(body, "base64url"), { dictionary }).toString());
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

const dhaka = (at) => new Date((at + 6 * 3600) * 1000).toISOString().slice(0, 19).replace("T", " ");

// Every field of a result except val_id and the two verify fields. For a payment at second "at".
function resultFields(session, outcome, methodKey, at) {
  const method = outcome === "cancel" ? null : METHODS[methodKey];
  const f = {
    tran_id: session.tran_id,
    status: { success: "VALID", failed: "FAILED", cancel: "CANCELLED" }[outcome],
    amount: session.total_amount,
    currency: session.currency,
    currency_type: session.currency,
    currency_amount: session.total_amount,
    tran_date: dhaka(at),
    store_id: session.store_id,
    card_type: method?.card_type || "",
    card_no: method?.card_no || "",
    card_brand: method?.card_brand || "",
    card_issuer: method ? "Demo Bank" : "",
    card_issuer_country: method ? "Bangladesh" : "",
    // Made from the payment itself, so the validation API can give the same ID again without a database.
    bank_tran_id: outcome === "cancel" ? "" : md5(`${SECRET}|${session.tran_id}|${at}|${outcome}`).slice(0, 16),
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
  }
  return f;
}

// val_id: SSLCommerz sends about 30 characters and merchants keep it in short columns. Ours carries only
// what the validation API cannot know (transaction, amount, method, time) plus a signature: about 65 characters.
const VAL_MAC = 16;
const SEP = "\x1f";
const valMac = (storeId, body) => createHmac("sha256", SECRET).update(`v|${storeId}|${body}`).digest("base64url").slice(0, VAL_MAC);

function makeValId(session, methodKey, at) {
  const clean = (v) => String(v || "").replaceAll(SEP, "");
  const core = [clean(session.tran_id), Math.round(Number(session.total_amount) * 100).toString(36), clean(session.currency), Object.keys(METHODS).indexOf(methodKey), at.toString(36)];
  const values = ["value_a", "value_b", "value_c", "value_d"].map((k) => clean(session[k]));
  const pack = (parts) => Buffer.from(parts.join(SEP)).toString("base64url");
  // value_a to value_d are in the val_id only when it stays below 100 characters. The return POST always has them.
  let body = pack([...core, ...values]);
  if (body.length + VAL_MAC > 99) body = pack(core);
  return body + valMac(session.store_id, body);
}

// The result fields for a val_id of this store, or null.
export function readValId(valId, storeId) {
  const v = String(valId || "");
  const body = v.slice(0, -VAL_MAC);
  const a = Buffer.from(v.slice(-VAL_MAC));
  const b = Buffer.from(valMac(storeId, body));
  if (!body || a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [tran_id, cents, currency, methodIndex, at, value_a, value_b, value_c, value_d] = Buffer.from(body, "base64url").toString().split(SEP);
  const session = { store_id: storeId, tran_id, total_amount: (parseInt(cents, 36) / 100).toFixed(2), currency, value_a, value_b, value_c, value_d };
  return { ...resultFields(session, "success", Object.keys(METHODS)[methodIndex], parseInt(at, 36)), val_id: v };
}

// The fields the gateway posts to the success / fail / cancel URL and to the IPN URL.
export function buildResult(session, outcome, methodKey, storePasswd) {
  const at = Math.floor(Date.now() / 1000);
  const f = resultFields(session, outcome, methodKey, at);
  if (outcome === "success") f.val_id = makeValId(session, methodKey, at);
  // The hash covers only the keys named in verify_key, so compute it before adding the two verify fields.
  return { ...f, verify_sign: verifySign(f, storePasswd), verify_key: Object.keys(f).join(",") };
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>*{box-sizing:border-box}body{font:15px/1.5 system-ui,sans-serif;margin:0;padding:32px 12px;color:#1f2937;background:#eef2f7}.box{max-width:560px;margin:0 auto;background:#fff;border-radius:16px;box-shadow:0 10px 40px rgba(16,42,77,.12);padding:28px 24px;text-align:center}.note{margin:-28px -24px 24px;background:#fff4d6;color:#6b4e00;font-size:12.5px;padding:8px 12px;border-radius:16px 16px 0 0;border-bottom:1px solid #f1dfa8}.badge{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;margin:0 auto 12px;color:#fff;font-size:32px;font-weight:700}.ok{background:#16a34a}.bad{background:#dc2626}.off{background:#6b7280}h1{font-size:22px;margin:0 0 4px}.sum{font-size:30px;font-weight:700;margin:4px 0 2px;font-variant-numeric:tabular-nums}.muted{color:#6b7280;margin:0;font-size:13.5px}dl{text-align:left;margin:20px 0;border:1px solid #e3e7ed;border-radius:12px;padding:4px 16px}dl div{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid #eef1f5}dl div:last-child{border:0}dt{color:#6b7280}dd{margin:0;font-weight:600;text-align:right;word-break:break-all}details{text-align:left;margin-bottom:20px}summary{cursor:pointer;color:#0b6bcb;font-weight:600;padding:6px 0}table{border-collapse:collapse;width:100%;font-size:13px;margin-top:8px}td,th{border-bottom:1px solid #eef1f5;padding:6px 8px 6px 0;text-align:left;word-break:break-all;vertical-align:top}th{color:#6b7280;font-weight:500;white-space:nowrap}.go{display:inline-block;background:#0b6bcb;color:#fff;text-decoration:none;font-weight:600;padding:12px 28px;border-radius:10px}:focus-visible{outline:2px solid #f59e0b;outline-offset:2px}</style></head><body><main class="box">${body}</main></body></html>`;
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
