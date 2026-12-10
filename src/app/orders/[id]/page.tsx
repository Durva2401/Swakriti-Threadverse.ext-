"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Circle, PackageCheck, PackageX, Truck, Wand2, XCircle, Star } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import type { OrderStatus } from "@/lib/types";
import { businessRules } from "@/lib/config/business";
import { cn, formatDate, inr } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { RequireAuth } from "@/components/site/require-auth";
import { ReviewForm } from "@/components/site/review-form";
import { payOrderWithRazorpay } from "@/lib/services/pay-order";
import { Button, ButtonLink } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Container, DemoTag, EmptyState, Skeleton } from "@/components/ui/misc";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "placed", label: "Order Placed" },
  { status: "confirmed", label: "Confirmed" },
  { status: "processing", label: "Processing" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];


const payLabel = { cod: "Cash on Delivery", demo_online: "UPI QR (demo)", razorpay: "Google Pay / UPI (Razorpay)" };

export default function OrderPage() {
  return (
    <RequireAuth>
      <Suspense>
        <OrderDetail />
      </Suspense>
    </RequireAuth>
  );
}

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const justPlaced = params.get("placed") === "1";
  const { repo, user, mode } = useApp();
  const { data: order, loading, reload } = useData((r) => r.getOrder(id), [id]);
  const { data: makers } = useData((r) => r.listMakers());
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  if (loading) return <Container className="py-12"><Skeleton className="h-96" /></Container>;
  if (!order || (order.customerId !== user?.id && user?.role !== "admin")) {
    return (
      <Container className="py-16">
        <EmptyState icon={<PackageX className="h-8 w-8" />} title="Order not found" description="We couldn't find this order on your account." action={<ButtonLink href="/account/orders">See my orders</ButtonLink>} />
      </Container>
    );
  }

  const cancelled = order.status === "cancelled";
  const currentIdx = STEPS.findIndex((s) => s.status === order.status);
  const at = (s: OrderStatus) => order.history.find((h) => h.status === s)?.at;
  const makerName = (mid: string) => makers?.find((m) => m.id === mid)?.name ?? "Maker";
  const canCancel = order.status === "placed" || order.status === "confirmed";

  async function retryPayment() {
    setPaying(true);
    try {
      const out = await payOrderWithRazorpay(order!, mode, repo, (reason) => toast.error(reason));
      if (out.status === "paid") {
        toast.success("Payment received. Thank you!");
        reload();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Payment didn't go through");
    } finally {
      setPaying(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      await repo.cancelOrder(order!.id);
      toast.success("Your order has been cancelled.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't cancel");
    } finally {
      setBusy(false);
      setConfirmCancel(false);
    }
  }

  return (
    <Container className="py-12">
      {justPlaced && !cancelled && (
        <div className="mb-10 overflow-hidden rounded-[4px] bg-forest text-ivory">
          <div className="motif-rule opacity-50" />
          <div className="flex flex-col gap-4 p-8 sm:flex-row sm:items-center">
            <CheckCircle2 className="h-12 w-12 shrink-0 text-gold" />
            <div>
              <h1 className="font-display text-[2.2rem] leading-tight">Thank you, {order.address.fullName.split(" ")[0]}. Your order is placed.</h1>
              <p className="mt-1 text-ivory/75">
                Order <span className="font-semibold text-ivory">{order.orderNumber}</span> · A confirmation has been sent to {order.customerEmail}
                {order.isDemo && " (simulated in demo mode)"}.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/account/orders" className="text-sm text-muted hover:text-forest">← All orders</Link>
          <h2 className="mt-2 font-display text-[2.4rem] text-forest">Order {order.orderNumber}</h2>
          <p className="text-sm text-muted">Placed {formatDate(order.createdAt, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {repo.simulateNextStatus && !cancelled && order.status !== "delivered" && (
            <Button variant="secondary" size="sm" onClick={() => repo.simulateNextStatus!(order.id)}>
              <Wand2 className="h-4 w-4" /> Simulate next status (demo)
            </Button>
          )}
          {order.paymentMethod === "razorpay" && order.paymentStatus === "pending" && !cancelled && (
            <Button size="sm" loading={paying} onClick={retryPayment}>Complete payment</Button>
          )}
          {canCancel && (
            <Button variant="outline" size="sm" onClick={() => setConfirmCancel(true)}>Cancel order</Button>
          )}
        </div>
      </div>

      {/* Tracker */}
      <section className="mt-8 rounded-[4px] border border-line bg-white p-6 sm:p-8" aria-label="Order tracking">
        {cancelled ? (
          <div className="flex items-center gap-3 text-terracotta">
            <XCircle className="h-6 w-6" />
            <div>
              <p className="font-medium">This order was cancelled</p>
              <p className="text-sm text-muted">{order.history.find((h) => h.status === "cancelled")?.note} · {formatDate(at("cancelled") ?? order.createdAt)}</p>
            </div>
          </div>
        ) : (
          <ol className="grid gap-6 sm:grid-cols-5 sm:gap-2">
            {STEPS.map((s, i) => {
              const done = i <= currentIdx;
              return (
                <li key={s.status} className="relative flex gap-3 sm:flex-col sm:items-center sm:text-center">
                  {i > 0 && (
                    <span className={cn("absolute hidden h-[2px] sm:block", done ? "bg-forest" : "bg-line")} style={{ left: "calc(-50% + 16px)", right: "calc(50% + 16px)", top: 15 }} />
                  )}
                  <span className={cn("relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2", done ? "border-forest bg-forest text-ivory" : "border-line bg-white text-line")}>
                    {s.status === "shipped" ? <Truck className="h-4 w-4" /> : s.status === "delivered" ? <PackageCheck className="h-4 w-4" /> : done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-3 w-3" />}
                  </span>
                  <div>
                    <p className={cn("text-sm font-medium", done ? "text-forest" : "text-muted")}>{s.label}</p>
                    <p className="text-xs text-muted">{at(s.status) ? formatDate(at(s.status)!, { day: "numeric", month: "short" }) : i === currentIdx + 1 ? "Up next" : ""}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="rounded-[4px] border border-line bg-white">
            <h3 className="border-b border-line px-6 py-4 font-display text-xl text-forest">Items</h3>
            <ul className="divide-y divide-line">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-center gap-4 px-6 py-4">
                  <span className="h-20 w-16 shrink-0 overflow-hidden rounded-[3px] border border-line">
                    <CraftArt art={it.art} label={it.productName} framed={false} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/products/${it.productSlug}`} className="font-medium hover:text-forest">{it.productName}</Link>
                    <p className="text-xs text-muted">by {makerName(it.makerId)} · {it.quantity} × {inr(it.unitPrice)}</p>
                    {order.status === "delivered" && (
                      <button onClick={() => setReviewing(it.productId)} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline">
                        <Star className="h-3.5 w-3.5" /> Review this piece
                      </button>
                    )}
                  </div>
                  <span className="font-semibold">{inr(it.lineTotal)}</span>
                </li>
              ))}
            </ul>
          </section>

          {order.splits.length > 0 && (
            <section className="rounded-[4px] border border-line bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
                <h3 className="font-display text-xl text-forest">Where your money goes</h3>
                <DemoTag>Simulated payout</DemoTag>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-muted">
                      <th className="px-6 py-3 font-medium">Maker</th>
                      <th className="px-3 py-3 text-right font-medium">Eligible</th>
                      <th className="px-3 py-3 text-right font-medium">Maker {order.splits[0].makerPct}%</th>
                      <th className="px-3 py-3 text-right font-medium">Pod {order.splits[0].podPct}%</th>
                      <th className="px-6 py-3 text-right font-medium">Swakriti {order.splits[0].platformPct}%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {order.splits.map((s) => (
                      <tr key={s.id}>
                        <td className="px-6 py-3">{makerName(s.makerId)}</td>
                        <td className="px-3 py-3 text-right">{inr(s.grossAmount)}</td>
                        <td className="px-3 py-3 text-right font-semibold text-forest">{inr(s.makerShare)}</td>
                        <td className="px-3 py-3 text-right">{inr(s.podShare)}</td>
                        <td className="px-6 py-3 text-right">{inr(s.platformShare)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="px-6 py-4 text-xs leading-relaxed text-muted">
                Each maker&apos;s share is calculated separately. {businessRules.eligibleAmountNote} Payout status:{" "}
                {order.splits.map((s) => s.payoutStatus).includes("paid") ? "paid (simulated)" : "pending until delivery"}. No real money transfer happens in this prototype.
              </p>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-[4px] border border-line bg-white p-6">
            <h3 className="font-display text-xl text-forest">Payment</h3>
            <dl className="mt-4 space-y-2 text-sm">
              <Row k="Subtotal" v={inr(order.subtotal)} />
              {order.discount > 0 && <Row k={`Discount (${order.couponCode})`} v={`−${inr(order.discount)}`} />}
              <Row k="Shipping" v={order.shipping ? inr(order.shipping) : "Free"} />
              <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>{inr(order.total)}</dd></div>
              <Row k="Method" v={payLabel[order.paymentMethod]} />
              <Row
                k="Status"
                v={
                  order.paymentStatus === "paid"
                    ? order.paymentMethod === "demo_online" ? "Paid (simulated)" : "Paid"
                    : order.paymentStatus === "pending"
                      ? order.paymentMethod === "razorpay" ? "Awaiting payment" : "Due on delivery"
                      : order.paymentStatus === "failed" ? "Not paid" : order.paymentStatus
                }
              />
              {order.paymentRef && <Row k="Reference" v={order.paymentRef} />}
            </dl>
          </section>
          <section className="rounded-[4px] border border-line bg-white p-6">
            <h3 className="font-display text-xl text-forest">Shipping to</h3>
            <address className="mt-3 text-sm not-italic leading-relaxed text-charcoal/80">
              {order.address.fullName}<br />
              {order.address.line1}<br />
              {order.address.line2 && <>{order.address.line2}<br /></>}
              {order.address.city}, {order.address.state} {order.address.pincode}<br />
              {order.address.phone}
            </address>
          </section>
          <ButtonLink href="/shop" variant="outline" className="w-full">Continue shopping</ButtonLink>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={cancel}
        loading={busy}
        tone="danger"
        title="Cancel this order?"
        description="The maker hasn't shipped it yet, so you can still cancel. Any online payment will be refunded. This can't be undone."
        confirmLabel="Yes, cancel order"
      />
      <Dialog open={!!reviewing} onClose={() => setReviewing(null)} title="Review your purchase">
        <div className="p-6">{reviewing && <ReviewGate productId={reviewing} onDone={() => setReviewing(null)} />}</div>
      </Dialog>
    </Container>
  );
}

function ReviewGate({ productId, onDone }: { productId: string; onDone: () => void }) {
  const { user } = useApp();
  const { data: can, loading } = useData((r) => r.canReview(user!.id, productId), [productId]);
  if (loading) return <Skeleton className="h-40" />;
  if (!can) return <p className="text-sm text-muted">You&apos;ve already reviewed this piece. Thank you!</p>;
  return <ReviewForm productId={productId} onDone={onDone} />;
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right">{v}</dd>
    </div>
  );
}
