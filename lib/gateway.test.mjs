import assert from "node:assert/strict";
import { test } from "node:test";
import { buildResult, isHttpUrl, sign, verify, verifySign } from "./gateway.mjs";

test("tokens: round trip, tamper, wrong type, expiry", () => {
  const t = sign("s", { tran_id: "A1" }, 60);
  assert.deepEqual(verify("s", t), { tran_id: "A1" });
  assert.equal(verify("v", t), null);
  assert.equal(verify("s", t.slice(0, -2) + "xx"), null);
  assert.equal(verify("s", "A" + t), null);
  assert.equal(verify("s", sign("s", {}, -5)), null);
  assert.equal(verify("s", undefined), null);
});

test("result: the merchant can check verify_sign and val_id", () => {
  const session = { store_id: "s1", tran_id: "A1", total_amount: "100.00", currency: "BDT" };
  const f = buildResult(session, "success", { card_type: "VISA-Demo Bank" }, "pw");
  assert.equal(f.status, "VALID");
  assert.equal(f.store_amount, "97.50");
  const { verify_sign, verify_key, ...rest } = f;
  const signed = Object.fromEntries(verify_key.split(",").map((k) => [k, rest[k]]));
  assert.equal(verifySign(signed, "pw"), verify_sign);
  assert.notEqual(verifySign(signed, "other"), verify_sign);
  assert.equal(verify("v", f.val_id).tran_id, "A1");
  assert.equal(buildResult(session, "failed", null, "pw").val_id, undefined);
  assert.equal(buildResult(session, "cancel", null, "pw").status, "CANCELLED");
});

test("only http(s) URLs are accepted", () => {
  assert.equal(isHttpUrl("https://example.com/ok"), true);
  assert.equal(isHttpUrl("javascript:alert(1)"), false);
  assert.equal(isHttpUrl("nope"), false);
});
