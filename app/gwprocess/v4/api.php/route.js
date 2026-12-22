import { formFields, isHttpUrl, origin, sign } from "@/lib/gateway.mjs";
import { findStore } from "@/lib/stores.mjs";

const fail = (failedreason) => Response.json({ status: "FAILED", failedreason, sessionkey: "", GatewayPageURL: "" });

// Create a payment session. Same path, fields and answer as SSLCommerz v4.
export async function POST(req) {
  let f;
  try {
    f = await formFields(req);
  } catch {
    return fail("Invalid request. Send the fields as form data.");
  }
  const store = findStore(f.store_id, f.store_passwd);
  if (!store) return fail("Store Credential Error Or Store is De-active");

  for (const k of ["total_amount", "currency", "tran_id", "success_url", "fail_url", "cancel_url"]) {
    if (!f[k]) return fail(`Required field missing: ${k}`);
  }
  const amount = Number(f.total_amount);
  if (!(amount > 0)) return fail("Invalid Information! 'total_amount' must be a number above 0");
  for (const k of ["success_url", "fail_url", "cancel_url", "ipn_url"]) {
    if (f[k] && !isHttpUrl(f[k])) return fail(`Invalid Information! '${k}' must be an http(s) URL`);
  }

  const session = { store_id: store.store_id, total_amount: amount.toFixed(2) };
  for (const k of ["currency", "tran_id", "success_url", "fail_url", "cancel_url", "ipn_url", "product_name", "value_a", "value_b", "value_c", "value_d"]) {
    if (f[k]) session[k] = f[k];
  }
  const sessionkey = sign("s", session, 3600);
  const url = `${origin(req)}/checkout/${sessionkey}`;
  return Response.json({
    status: "SUCCESS",
    failedreason: "",
    sessionkey,
    redirectGatewayURL: url,
    GatewayPageURL: url,
    storeBanner: "",
    storeLogo: "",
    store_name: store.store_name,
    desc: [],
    is_direct_pay_enable: "0",
  });
}
