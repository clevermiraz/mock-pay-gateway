import { autoPost, buildResult, formFields, page, verify } from "@/lib/gateway.mjs";
import { METHODS } from "@/lib/methods.mjs";
import { storeById } from "@/lib/stores.mjs";

// The checkout page posts here. It sends the IPN, then returns the customer to the merchant.
export async function POST(req) {
  const f = await formFields(req).catch(() => ({}));
  const session = verify("s", f.token);
  const store = session && storeById(session.store_id);
  if (!store) return page("Session expired", "<h1>Session invalid or expired</h1><p>Create a new payment session.</p>", 400);

  const outcome = ["success", "failed", "cancel"].includes(f.outcome) ? f.outcome : "failed";
  const fields = buildResult(session, outcome, outcome === "cancel" ? null : METHODS[f.method], store.store_passwd);

  if (session.ipn_url) {
    // shortcut: the server calls a URL the store sent (http/https only, 5 s limit); fine for a demo, restrict hosts for more.
    await fetch(session.ipn_url, { method: "POST", body: new URLSearchParams(fields), signal: AbortSignal.timeout(5000) }).catch(() => {});
  }
  const target = { success: session.success_url, failed: session.fail_url, cancel: session.cancel_url }[outcome];
  return autoPost(target, fields);
}
