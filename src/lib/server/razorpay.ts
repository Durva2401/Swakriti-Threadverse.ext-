import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay server helpers. RAZORPAY_KEY_SECRET is read here only, on the server.
 * Docs: https://razorpay.com/docs/payments/server-integration/
 */
const API = "https://api.razorpay.com/v1";

export function razorpayConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function authHeader() {
  const id = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!.trim();
  const secret = process.env.RAZORPAY_KEY_SECRET!.trim();
  return "Basic " + Buffer.from(`${id}:${secret}`).toString("base64");
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

/** Creates a Razorpay order. `amountInRupees` is converted to paise. */
export async function createRazorpayOrder(amountInRupees: number, receipt: string, notes: Record<string, string>) {
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: Math.round(amountInRupees * 100), currency: "INR", receipt: receipt.slice(0, 40), notes }),
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error?.description ?? `Razorpay order failed (${res.status})`);
  }
  return body as RazorpayOrder;
}

function safeEqualHex(a: string, b: string) {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

/** Checkout signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyPaymentSignature(razorpayOrderId: string, razorpayPaymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!.trim())
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  return /^[0-9a-f]+$/i.test(signature) && safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw_body, webhook_secret) */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return /^[0-9a-f]+$/i.test(signature) && safeEqualHex(expected, signature);
}
