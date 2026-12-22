import { esc, formFields, page, table } from "@/lib/gateway.mjs";

const VIEW = {
  VALID: ["ok", "✓", "Payment successful", "The merchant received a VALID result."],
  FAILED: ["bad", "✕", "Payment failed", "The merchant received a FAILED result."],
  CANCELLED: ["off", "–", "Payment cancelled", "The customer cancelled the payment."],
};

// Stands in for a merchant's success / fail / cancel page: it shows what the gateway posted.
export async function POST(req) {
  const f = await formFields(req).catch(() => ({}));
  const [tone, mark, title, text] = VIEW[f.status] || VIEW.FAILED;
  const rows = [["Transaction ID", f.tran_id], ["Status", f.status], ["Method", f.card_type], ["Date", f.tran_date], ["Bank transaction ID", f.bank_tran_id]]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
    .join("");
  return page(
    "Demo merchant page",
    `<p class="note">Demo merchant page. No real payment.</p>
<div class="badge ${tone}" aria-hidden="true">${mark}</div>
<h1>${title}</h1>
${f.amount ? `<p class="sum">${esc(f.currency || "")} ${esc(f.amount)}</p>` : ""}
<p class="muted">${text}</p>
<dl>${rows}</dl>
<details><summary>All ${Object.keys(f).length} fields the gateway posted</summary>${table(f)}</details>
<a class="go" href="/">Back to the start</a>`,
  );
}
