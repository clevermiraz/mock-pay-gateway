import { readValId } from "@/lib/gateway.mjs";
import { findStore } from "@/lib/stores.mjs";

// Order validation. Same path and query as SSLCommerz: ?val_id=&store_id=&store_passwd=&format=json
export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const store = findStore(q.get("store_id"), q.get("store_passwd"));
  if (!store) return Response.json({ status: "FAILED", error: "Store Credential Error Or Store is De-active" });

  const data = readValId(q.get("val_id"), store.store_id);
  if (!data) return Response.json({ status: "INVALID_TRANSACTION" });

  const validated_on = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 19).replace("T", " ");
  return Response.json({ ...data, validated_on });
}
