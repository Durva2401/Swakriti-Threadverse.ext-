import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/server/supabase-admin";
import { verifyWebhookSignature } from "@/lib/server/razorpay";

/**
 * Optional safety net: Razorpay calls this when a payment is captured, so an order
 * is still marked paid if the customer closed the tab before the browser verified it.
 * Set it up in Razorpay Dashboard -> Webhooks once the site has a public URL:
 *   URL: https://<your-domain>/api/payments/razorpay/webhook
 *   Events: payment.captured, order.paid
 *   Secret: same value as RAZORPAY_WEBHOOK_SECRET
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });

  const event = JSON.parse(raw) as {
    event: string;
    payload?: { payment?: { entity?: { id: string; order_id: string; notes?: Record<string, string> } }; order?: { entity?: { id: string; notes?: Record<string, string> } } };
  };
  if (event.event !== "payment.captured" && event.event !== "order.paid") return NextResponse.json({ ok: true });

  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return NextResponse.json({ ok: true });
  const admin = getAdminSupabase();
  // Find our order from the Razorpay order id we stored when the payment started.
  const { data: row } = await admin.from("payments").select("order_id").eq("gateway_order_id", payment.order_id).maybeSingle();
  const swakritiOrderId = row?.order_id ?? event.payload?.order?.entity?.notes?.swakriti_order_id;
  if (!swakritiOrderId) return NextResponse.json({ ok: true });

  const { error } = await admin.rpc("confirm_razorpay_payment", {
    p_order_id: swakritiOrderId,
    p_gateway_order_id: payment.order_id,
    p_gateway_payment_id: payment.id,
  });
  // 200 even on mismatch so Razorpay doesn't retry forever; the error is logged.
  if (error) console.error("[razorpay webhook]", error.message);
  return NextResponse.json({ ok: true });
}
