"use client";

/**
 * Browser side of Razorpay Checkout. Only the public key id is used here; the
 * order is created and the payment verified by our API routes on the server.
 * Google Pay is shown first: on phones it opens the GPay app (UPI intent),
 * on desktop the customer scans a UPI QR or enters their UPI ID.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    Razorpay?: any;
  }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

function loadScript(): Promise<void> {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    const s = existing ?? document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't load Razorpay. Check your internet connection and try again."));
    if (!existing) document.body.appendChild(s);
  });
}

export const razorpayEnabled = Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);

export type RazorpayOutcome = { status: "paid"; paymentId: string } | { status: "dismissed" };

/** Razorpay is offered in demo mode too, but only with TEST keys. */
export const razorpayTestMode = Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.startsWith("rzp_test_"));

/** Details of a demo-mode order (kept in the browser), sent so the server can create a TEST Razorpay order. */
export interface DemoPaymentOrder {
  orderNumber: string;
  amount: number;
  name?: string;
  email?: string;
  phone?: string;
}

export async function payWithRazorpay(orderId: string, onFailed?: (reason: string) => void, demo?: DemoPaymentOrder): Promise<RazorpayOutcome> {
  await loadScript();
  const res = await fetch(demo ? "/api/payments/razorpay/demo-order" : "/api/payments/razorpay/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(demo ? { orderId, ...demo } : { orderId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Couldn't start the payment");

  return new Promise<RazorpayOutcome>((resolve, reject) => {
    let settled = false;
    const rzp = new window.Razorpay({
      key: data.keyId,
      order_id: data.razorpayOrderId,
      amount: data.amount,
      currency: data.currency,
      name: "Swakriti",
      description: `Order ${data.orderNumber}`,
      prefill: { ...data.prefill, method: "upi" },
      notes: { swakriti_order_id: orderId },
      theme: { color: "#173D32" },
      config: {
        display: {
          blocks: {
            gpay: {
              name: "Pay with Google Pay",
              instruments: [{ method: "upi", flows: ["intent", "qr", "collect"], apps: ["google_pay"] }],
            },
            upi: {
              name: "Other UPI apps",
              instruments: [{ method: "upi", flows: ["intent", "qr", "collect"], apps: ["phonepe", "paytm", "bhim"] }],
            },
            other: {
              name: "Cards, netbanking & wallets",
              instruments: [{ method: "card" }, { method: "netbanking" }, { method: "wallet" }],
            },
          },
          sequence: ["block.gpay", "block.upi", "block.other"],
          preferences: { show_default_blocks: false },
        },
      },
      handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        settled = true;
        try {
          const v = await fetch(demo ? "/api/payments/razorpay/demo-verify" : "/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId, ...resp }),
          });
          const vd = await v.json();
          if (!v.ok) throw new Error(vd.error ?? "Payment verification failed");
          resolve({ status: "paid", paymentId: resp.razorpay_payment_id });
        } catch (e) {
          reject(e);
        }
      },
      modal: {
        ondismiss: () => {
          if (!settled) resolve({ status: "dismissed" });
        },
        confirm_close: true,
      },
      retry: { enabled: true },
    });
    rzp.on("payment.failed", (r: { error?: { description?: string } }) => {
      onFailed?.(r.error?.description ?? "Payment failed. You can try again or choose another method.");
    });
    rzp.open();
  });
}
