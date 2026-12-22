import { formFields, origin, sign } from "@/lib/gateway.mjs";
import { firstStore } from "@/lib/stores.mjs";

// "Try a demo payment" on the home page: a session for the first store that returns to /demo/return.
export async function POST(req) {
  const f = await formFields(req).catch(() => ({}));
  const amount = Number(f.amount) > 0 ? Number(f.amount) : 100;
  const back = `${origin(req)}/demo/return`;
  const token = sign("s", {
    store_id: firstStore().store_id,
    total_amount: amount.toFixed(2),
    currency: "BDT",
    tran_id: `demo${Date.now()}`,
    success_url: back,
    fail_url: back,
    cancel_url: back,
  }, 3600);
  return Response.redirect(`${origin(req)}/checkout/${token}`, 303);
}
