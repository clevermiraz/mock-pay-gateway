import assert from "node:assert/strict";
import { test } from "node:test";
import { buildResult, isHttpUrl, readValId, sign, verify, verifySign } from "./gateway.mjs";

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
  const f = buildResult(session, "success", "visa", "pw");
  assert.equal(f.status, "VALID");
  assert.equal(f.store_amount, "97.50");
  const { verify_sign, verify_key, ...rest } = f;
  const signed = Object.fromEntries(verify_key.split(",").map((k) => [k, rest[k]]));
  assert.equal(verifySign(signed, "pw"), verify_sign);
  assert.notEqual(verifySign(signed, "other"), verify_sign);
  const again = readValId(f.val_id, "s1");
  for (const k of verify_key.split(",")) assert.equal(again[k], f[k], k); // validation gives the same fields
  assert.equal(readValId(f.val_id, "s2"), null); // another store
  assert.equal(readValId(f.val_id.slice(0, -1) + "x", "s1"), null);
  assert.equal(readValId("", "s1"), null);
  assert.equal(buildResult(session, "failed", "visa", "pw").val_id, undefined);
  const cancelled = buildResult(session, "cancel", "visa", "pw");
  assert.equal(cancelled.status, "CANCELLED");
  assert.equal(cancelled.card_type, "");
});

test("only http(s) URLs are accepted", () => {
  assert.equal(isHttpUrl("https://example.com/ok"), true);
  assert.equal(isHttpUrl("javascript:alert(1)"), false);
  assert.equal(isHttpUrl("nope"), false);
});

test("tokens stay short enough for a varchar(500) payment URL", () => {
  const u = "https://api.example-shop.com/api/v1/payments/sslcommerz";
  const session = { store_id: "qtecs5fb4cd3c92929", total_amount: "1500.00", currency: "BDT", tran_id: "ORD-20261222-000123", success_url: `${u}/success/`, fail_url: `${u}/fail/`, cancel_url: `${u}/cancel/`, ipn_url: `${u}/ipn/`, product_name: "Order 123", value_a: "123" };
  const key = sign("s", session, 3600);
  assert.deepEqual(verify("s", key), session);
  assert.ok(key.length < 300, `sessionkey is ${key.length}`);
  const id = buildResult(session, "success", "bkash", "pw").val_id;
  assert.ok(id.length < 100, `val_id is ${id.length}`);
  assert.equal(readValId(id, session.store_id).value_a, "123");
  // Long value_ fields are left out of the val_id, so it still fits a varchar(100) column.
  const long = buildResult({ ...session, value_a: "x".repeat(80) }, "success", "bkash", "pw");
  assert.ok(long.val_id.length < 100);
  assert.equal(long.value_a.length, 80);
  assert.equal(readValId(long.val_id, session.store_id).value_a, "");
});
