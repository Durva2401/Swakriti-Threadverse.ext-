import { NextResponse } from "next/server";
import { razorpayConfigured, verifyPaymentSignature } from "@/lib/server/razorpay";

/** Demo mode only: checks the Razorpay TEST payment signature. The browser then marks its demo order paid. */
export async function POST(req: Request) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Razorpay is not configured" }, { status: 503 });
  const b = (await req.json().catch(() => ({}))) as { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  if (!b.razorpay_order_id || !b.razorpay_payment_id || !b.razorpay_signature) {
    return NextResponse.json({ error: "Missing payment details" }, { status: 400 });
  }
  if (!verifyPaymentSignature(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) {
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
