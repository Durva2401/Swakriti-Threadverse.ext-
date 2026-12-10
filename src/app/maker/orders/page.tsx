"use client";

import { useState } from "react";
import { ChevronDown, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import type { Order, OrderStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { statusLabel, statusTone } from "@/lib/order-status";
import { cn, formatDate, inr } from "@/lib/utils";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, Tabs } from "@/components/workspace/ui";

const next: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  placed: { status: "confirmed", label: "Confirm order" },
  confirmed: { status: "processing", label: "Start packing" },
  processing: { status: "shipped", label: "Mark shipped" },
  shipped: { status: "delivered", label: "Mark delivered" },
};

export default function MakerOrdersPage() {
  return <VerifiedOnly>{(m) => <Orders makerId={m.id} />}</VerifiedOnly>;
}

function Orders({ makerId }: { makerId: string }) {
  const { data: orders } = useData((r) => r.listMakerOrders(makerId), [makerId]);
  const [tab, setTab] = useState<"open" | "shipped" | "delivered" | "cancelled" | "all">("open");
  if (!orders) return <Skeleton className="h-[420px] w-full" />;
  const groups = {
    open: orders.filter((o) => ["placed", "confirmed", "processing"].includes(o.status)),
    shipped: orders.filter((o) => o.status === "shipped"),
    delivered: orders.filter((o) => o.status === "delivered"),
    cancelled: orders.filter((o) => o.status === "cancelled"),
    all: orders,
  };
  return (
    <div>
      <PageHeader eyebrow="Orders" title="Orders and fulfilment" description="Move each order along as you pack and ship it. The customer is notified at every step." />
      {orders.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="h-8 w-8" />} title="No orders yet" description="When customers buy your products, they'll appear here with shipping details." />
      ) : (
        <>
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "open", label: "To fulfil", count: groups.open.length },
              { value: "shipped", label: "Shipped", count: groups.shipped.length },
              { value: "delivered", label: "Delivered", count: groups.delivered.length },
              { value: "cancelled", label: "Cancelled", count: groups.cancelled.length },
              { value: "all", label: "All", count: orders.length },
            ]}
          />
          <div className="space-y-3">
            {groups[tab].map((o) => <OrderRow key={o.id} order={o} makerId={makerId} />)}
            {groups[tab].length === 0 && <p className="py-10 text-center text-sm text-muted">Nothing in this list.</p>}
          </div>
        </>
      )}
    </div>
  );
}

function OrderRow({ order, makerId }: { order: Order; makerId: string }) {
  const { repo } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const mine = order.items.filter((i) => i.makerId === makerId);
  const split = order.splits.find((s) => s.makerId === makerId);
  const step = next[order.status];

  async function advance() {
    if (!step) return;
    setBusy(true);
    try {
      await repo.updateOrderStatus(order.id, step.status);
      toast.success(`${order.orderNumber}: ${statusLabel[step.status]}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the order");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel bodyClassName="p-0">
      <div className="flex flex-wrap items-center gap-4 px-5 py-4">
        <button onClick={() => setOpen(!open)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open}>
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
          <div className="min-w-0">
            <p className="font-medium">{order.orderNumber} <span className="font-normal text-muted">· {formatDate(order.createdAt)}</span></p>
            <p className="truncate text-sm text-muted">{mine.map((i) => `${i.productName} × ${i.quantity}`).join(", ")}</p>
          </div>
        </button>
        <span className="tabular-nums">{inr(mine.reduce((s, i) => s + i.lineTotal, 0))}</span>
        <Badge tone={statusTone[order.status]}>{statusLabel[order.status]}</Badge>
        {step && <Button size="sm" onClick={advance} loading={busy}>{step.label}</Button>}
      </div>
      {open && (
        <div className="grid gap-6 border-t border-line px-5 py-4 text-sm md:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Ship to</p>
            <p className="mt-1">{order.address.fullName}<br />{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}<br />{order.address.city}, {order.address.state} {order.address.pincode}<br />{order.address.phone}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Payment</p>
            <p className="mt-1 capitalize">{order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod.replace("_", " ")} · {order.paymentStatus}</p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">History</p>
            <ul className="mt-1 space-y-0.5 text-muted">
              {order.history.map((h, i) => <li key={i}>{statusLabel[h.status]} · {formatDate(h.at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</li>)}
            </ul>
          </div>
          {split && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Your split</p>
              <dl className="mt-1 space-y-0.5">
                <div className="flex justify-between"><dt>Eligible amount</dt><dd className="tabular-nums">{inr(split.grossAmount)}</dd></div>
                <div className="flex justify-between font-medium text-forest"><dt>You ({split.makerPct}%)</dt><dd className="tabular-nums">{inr(split.makerShare)}</dd></div>
                <div className="flex justify-between text-muted"><dt>Pod ({split.podPct}%)</dt><dd className="tabular-nums">{inr(split.podShare)}</dd></div>
                <div className="flex justify-between text-muted"><dt>Swakriti ({split.platformPct}%)</dt><dd className="tabular-nums">{inr(split.platformShare)}</dd></div>
              </dl>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
