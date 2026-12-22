import { formFields, page, table } from "@/lib/gateway.mjs";

// Stands in for a merchant's success / fail / cancel page: it shows what the gateway posted.
export async function POST(req) {
  const f = await formFields(req).catch(() => ({}));
  return page("Demo merchant page", `<h1>Merchant received: ${f.status === "VALID" ? "payment successful" : f.status === "CANCELLED" ? "payment cancelled" : "payment failed"}</h1><p>These are the fields the gateway posted to the merchant URL.</p>${table(f)}<p><a href="/">Back to the start</a></p>`);
}
