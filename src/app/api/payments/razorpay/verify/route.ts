import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/server/supabase-admin";
import { razorpayConfigured, verifyPaymentSignature } from "@/lib/server/razorpay";

/**
 * Called by the browser after Razorpay Checkout succeeds. The order is only marked
 * paid if the HMAC signature checks out with our secret key.
 */
export async function POST(req: Request) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Razorpay is not configured" }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as {
    orderId?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ error: "Missing payment details" }, { status: 400 });
  }

  const supabase = await getServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const { data: order } = await supabase.from("orders").select("id").eq("id", orderId).eq("customer_id", auth.user.id).maybeSingle();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
  }

  const { error } = await getAdminSupabase().rpc("confirm_razorpay_payment", {
    p_order_id: orderId,
    p_gateway_order_id: razorpay_order_id,
    p_gateway_payment_id: razorpay_payment_id,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 409 });
  return NextResponse.json({ ok: true });
}
