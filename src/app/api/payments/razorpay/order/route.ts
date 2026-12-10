import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/server/supabase-admin";
import { createRazorpayOrder, razorpayConfigured } from "@/lib/server/razorpay";

/**
 * Creates (or re-creates, for a retry) the Razorpay order for a Swakriti order
 * that the signed-in customer already placed with payment method "razorpay".
 * The amount always comes from the database, never from the browser.
 */
export async function POST(req: Request) {
  if (!razorpayConfigured()) {
    return NextResponse.json({ error: "Razorpay keys are not configured on the server." }, { status: 503 });
  }
  const { orderId } = (await req.json().catch(() => ({}))) as { orderId?: string };
  if (!orderId) return NextResponse.json({ error: "Missing order" }, { status: 400 });

  const supabase = await getServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  // RLS: the customer can only read their own order.
  const { data: order, error } = await supabase
    .from("orders")
    .select("id, order_number, total, payment_method, payment_status, status, customer_email, shipping_address")
    .eq("id", orderId)
    .eq("customer_id", auth.user.id)
    .maybeSingle();
  if (error || !order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.payment_method !== "razorpay") return NextResponse.json({ error: "This order isn't an online payment" }, { status: 400 });
  if (order.payment_status === "paid") return NextResponse.json({ error: "This order is already paid" }, { status: 409 });
  if (order.status === "cancelled") return NextResponse.json({ error: "This order was cancelled" }, { status: 409 });

  try {
    const rzp = await createRazorpayOrder(order.total, order.order_number, {
      swakriti_order_id: order.id,
      swakriti_order_number: order.order_number,
    });
    const admin = getAdminSupabase();
    const { error: attachErr } = await admin.rpc("attach_gateway_order", { p_order_id: order.id, p_gateway_order_id: rzp.id });
    if (attachErr) throw new Error(attachErr.message);

    const addr = (order.shipping_address ?? {}) as { fullName?: string; phone?: string };
    return NextResponse.json({
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      razorpayOrderId: rzp.id,
      amount: rzp.amount,
      currency: rzp.currency,
      orderNumber: order.order_number,
      prefill: { name: addr.fullName ?? "", email: order.customer_email, contact: (addr.phone ?? "").replace(/\D/g, "").slice(-10) },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Couldn't start the payment" }, { status: 502 });
  }
}
