import type { Order, OrderStatus, OrderStatusEvent, PaymentMethod } from "@/lib/types";
import { products } from "./products";
import { pods } from "./ops";
import { splitOrderByMaker } from "@/lib/services/revenue-split";
import { calculateTotals } from "@/lib/services/pricing";

// DEMO DATA: 8 orders for the demo customer, covering every order status.

export const DEMO_CUSTOMER_ID = "demo_customer";
export const DEMO_CUSTOMER_EMAIL = "aarav.demo@swakriti.in";

const address = {
  fullName: "Aarav Shah",
  email: DEMO_CUSTOMER_EMAIL,
  phone: "+91 98250 12345",
  line1: "14, Shantikunj Society, Old Padra Road",
  line2: "Near Akota Garden",
  city: "Vadodara",
  state: "Gujarat",
  pincode: "390020",
};

const flow: OrderStatus[] = ["placed", "confirmed", "processing", "shipped", "delivered"];

function history(status: OrderStatus, start: string): OrderStatusEvent[] {
  const t0 = new Date(start).getTime();
  const day = 86400000;
  if (status === "cancelled") {
    return [
      { status: "placed", at: new Date(t0).toISOString() },
      { status: "cancelled", at: new Date(t0 + day * 0.3).toISOString(), note: "Cancelled by customer before dispatch" },
    ];
  }
  const upto = flow.indexOf(status);
  return flow.slice(0, upto + 1).map((s, i) => ({ status: s, at: new Date(t0 + day * i * 1.2).toISOString() }));
}

function order(
  n: number,
  createdAt: string,
  status: OrderStatus,
  lines: [string, number][],
  paymentMethod: PaymentMethod,
  coupon?: string,
): Order {
  const id = `ord_demo_${String(n).padStart(2, "0")}`;
  const items = lines.map(([pid, qty], i) => {
    const p = products.find((x) => x.id === pid)!;
    return {
      id: `${id}_i${i + 1}`,
      orderId: id,
      productId: p.id,
      makerId: p.makerId,
      productName: p.name,
      productSlug: p.slug,
      unitPrice: p.price,
      quantity: qty,
      lineTotal: p.price * qty,
      art: p.art[0],
    };
  });
  const totals = calculateTotals(
    items.reduce((s, i) => s + i.lineTotal, 0),
    coupon,
  );
  // The two oldest delivered orders are paid out; order 3 is delivered but still waiting, so the admin payouts screen has work to show.
  const payoutStatus = status === "delivered" ? (n <= 2 ? "paid" : "pending") : status === "cancelled" ? "failed" : "pending";
  const splits = status === "cancelled"
    ? []
    : splitOrderByMaker(items, totals.discount).map((s, i) => ({
        id: `txn_demo_${String(n).padStart(2, "0")}_${i + 1}`,
        orderId: id,
        makerId: s.makerId,
        podId: pods.find((p) => p.makerId === s.makerId)?.id ?? null,
        grossAmount: s.grossAmount,
        makerShare: s.makerShare,
        podShare: s.podShare,
        platformShare: s.platformShare,
        makerPct: s.makerPct,
        podPct: s.podPct,
        platformPct: s.platformPct,
        payoutStatus: payoutStatus as "paid" | "pending",
        createdAt,
      }));
  return {
    id,
    orderNumber: `SWK-${2611000 + n * 37}`,
    customerId: DEMO_CUSTOMER_ID,
    customerEmail: DEMO_CUSTOMER_EMAIL,
    address,
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    couponCode: totals.couponCode,
    shipping: totals.shipping,
    total: totals.total,
    paymentMethod,
    paymentStatus:
      status === "cancelled" ? "refunded" : paymentMethod === "cod" && status !== "delivered" ? "pending" : "paid",
    paymentRef: paymentMethod === "demo_online" ? `DEMO-PAY-${n}0042` : null,
    status,
    history: history(status, createdAt),
    splits,
    createdAt,
    isDemo: true,
  };
}

export const seedOrders: Order[] = [
  order(1, "2026-10-14T11:20:00.000Z", "delivered", [["pr_neel_vase", 1], ["pr_chai_mugs", 1]], "demo_online"),
  order(2, "2026-10-29T16:05:00.000Z", "delivered", [["pr_bhujodi_shawl", 1]], "cod"),
  order(3, "2026-11-08T09:45:00.000Z", "delivered", [["pr_kundan_jhumka", 1], ["pr_mirror_cushion", 2]], "demo_online", "SWAKRITI10"),
  order(4, "2026-11-16T19:30:00.000Z", "shipped", [["pr_sheesham_box", 1]], "demo_online"),
  order(5, "2026-11-21T13:10:00.000Z", "processing", [["pr_neem_soap", 2], ["pr_vetiver_candle", 1]], "cod"),
  order(6, "2026-11-24T10:00:00.000Z", "confirmed", [["pr_dhokra_elephant", 1], ["pr_brass_diya", 1]], "demo_online", "HANDMADE200"),
  order(7, "2026-11-27T08:15:00.000Z", "placed", [["pr_chikan_dupatta", 1]], "cod"),
  order(8, "2026-11-05T12:00:00.000Z", "cancelled", [["pr_jaali_tray", 1]], "demo_online"),
];
