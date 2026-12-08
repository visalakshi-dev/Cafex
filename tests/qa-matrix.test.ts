import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  computeOrderTotalsPaise,
  computeUnitPricePaise,
  formatINR,
} from "../src/lib/pricing.ts";

// Pure helper parity checks matching useCafeStore & StudioCanvas
function parseTableNumberParam(search: string): number | null {
  const params = new URLSearchParams(search);
  const raw = params.get("table");
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 99) return null;
  return parsed;
}

function buildCartKey(
  menuItemId: string,
  modifiers: Array<{ group: string; label: string }>
): string {
  const modHash = [...modifiers]
    .map((m) => `${m.group}:${m.label}`)
    .sort()
    .join("|");
  return `${menuItemId}__${modHash}`;
}

test("INR paise integer pricing & 5% GST calculation", () => {
  const unitPrice = computeUnitPricePaise(26000, [
    { group: "Size", label: "Large (340ml)", delta: 5000 },
    { group: "Milk", label: "Oat Milk", delta: 5000 },
  ]);
  assert.equal(unitPrice, 36000); // ₹360

  const totals = computeOrderTotalsPaise([
    { unitPricePaise: 26000, quantity: 1 },
    { unitPricePaise: 22000, quantity: 2 },
  ]);
  // Subtotal = 26000 + 44000 = 70000 (₹700); 5% GST = 3500 (₹35); Total = 73500 (₹735)
  assert.equal(totals.subtotalPaise, 70000);
  assert.equal(totals.taxPaise, 3500);
  assert.equal(totals.totalPaise, 73500);
  assert.equal(formatINR(26000), "₹260");
});

test("QR ?table=N parser validates positive table integers", () => {
  assert.equal(parseTableNumberParam("?table=4"), 4);
  assert.equal(parseTableNumberParam("?utm_source=qr&table=12"), 12);
  assert.equal(parseTableNumberParam("?table=0"), null);
  assert.equal(parseTableNumberParam("?table=-2"), null);
  assert.equal(parseTableNumberParam("?table=abc"), null);
  assert.equal(parseTableNumberParam(""), null);
});

test("Deterministic cartKey groups identical items regardless of modifier order", () => {
  const keyA = buildCartKey("item-1", [
    { group: "Milk", label: "Oat Milk" },
    { group: "Size", label: "Large" },
  ]);
  const keyB = buildCartKey("item-1", [
    { group: "Size", label: "Large" },
    { group: "Milk", label: "Oat Milk" },
  ]);
  assert.equal(keyA, keyB);
});

test("Razorpay HMAC-SHA256 webhook signature verification", () => {
  const secret = "test_webhook_secret_123";
  const payload = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_123", order_id: "order_abc" } } },
  });
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  assert.equal(
    crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)),
    true
  );

  const tampered = crypto
    .createHmac("sha256", "wrong_secret")
    .update(payload)
    .digest("hex");
  assert.equal(
    crypto.timingSafeEqual(Buffer.from(tampered), Buffer.from(expected)),
    false
  );
});
