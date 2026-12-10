import { NextResponse } from "next/server";
import { createRazorpayOrder, razorpayConfigured } from "@/lib/server/razorpay";

/**
 * Demo mode only (no Supabase): creates a Razorpay TEST order for an order that lives
 * in the browser's demo data. Refused for live keys, because the amount comes from the browser.
 */
export async function POST(req: Request) {
  if (!razorpayConfigured()) {
    return NextResponse.json({ error: "Add NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.local, then restart npm run dev." }, { status: 503 });
  }
  if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!.startsWith("rzp_test_")) {
    return NextResponse.json({ error: "Demo payments only work with Razorpay TEST keys (rzp_test_...)." }, { status: 403 });
  }
  const b = (await req.json().catch(() => ({}))) as { orderId?: string; orderNumber?: string; amount?: number; name?: string; email?: string; phone?: string };
  const amount = Number(b.amount);
  if (!b.orderId || !b.orderNumber || !Number.isFinite(amount) || amount <= 0 || amount > 500000) {
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  }
  try {
    const rzp = await createRazorpayOrder(amount, b.orderNumber, { swakriti_order_id: b.orderId, swakriti_demo: "true" });
    return NextResponse.json({
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      razorpayOrderId: rzp.id,
      amount: rzp.amount,
      currency: rzp.currency,
      orderNumber: b.orderNumber,
      prefill: { name: b.name ?? "", email: b.email ?? "", contact: (b.phone ?? "").replace(/\D/g, "").slice(-10) },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Couldn't start the payment" }, { status: 502 });
  }
}
