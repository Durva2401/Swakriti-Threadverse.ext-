"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import type { OrderStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { statusLabel, statusTone } from "@/lib/order-status";
import { cn, formatDate, inr } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Select } from "@/components/ui/form";
import { PageHeader, Panel, Table, Td, Th } from "@/components/workspace/ui";

const STATUSES: OrderStatus[] = ["placed", "confirmed", "processing", "shipped", "delivered", "cancelled"];

export default function AdminOrdersPage() {
  const { repo } = useApp();
  const { data } = useData(async (r) => {
    const [orders, makers] = await Promise.all([r.listAllOrders(), r.listAllMakers()]);
    return { orders, makers };
  });
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [open, setOpen] = useState<string | null>(null);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const shown = status === "all" ? data.orders : data.orders.filter((o) => o.status === status);

  async function update(id: string, s: OrderStatus) {
    try {
      await repo.updateOrderStatus(id, s, "Updated by Swakriti team");
      toast.success(`Order ${statusLabel[s].toLowerCase()}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the order");
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Orders" title="All orders" description="Monitor fulfilment, update status, and see how each order's value was split." />
      <Panel>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-9 w-auto text-sm">
            <option value="all">All statuses ({data.orders.length})</option>
            {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]} ({data.orders.filter((o) => o.status === s).length})</option>)}
          </Select>
        </div>
        <Table>
          <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Makers</Th><Th className="text-right">Total</Th><Th>Payment</Th><Th>Status</Th></tr></thead>
          <tbody>
            {shown.map((o) => (
              <Fragment key={o.id}>
                <tr>
                  <Td>
                    <button onClick={() => setOpen(open === o.id ? null : o.id)} className="flex items-center gap-2 text-left" aria-expanded={open === o.id}>
                      <ChevronDown className={cn("h-4 w-4 text-muted transition-transform", open === o.id && "rotate-180")} />
                      <span><span className="block font-medium">{o.orderNumber}</span><span className="block text-xs text-muted">{formatDate(o.createdAt)}{o.isDemo ? " · demo" : ""}</span></span>
                    </button>
                  </Td>
                  <Td>{o.address.fullName}<span className="block text-xs text-muted">{o.address.city}</span></Td>
                  <Td className="text-xs">{[...new Set(o.items.map((i) => data.makers.find((m) => m.id === i.makerId)?.name ?? i.makerId))].join(", ")}</Td>
                  <Td className="text-right tabular-nums">{inr(o.total)}</Td>
                  <Td className="text-xs capitalize">{o.paymentMethod === "cod" ? "COD" : o.paymentMethod.replace("_", " ")} · {o.paymentStatus}</Td>
                  <Td>
                    {o.status === "cancelled" ? <Badge tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge> : (
                      <Select aria-label={`Status of ${o.orderNumber}`} value={o.status} onChange={(e) => update(o.id, e.target.value as OrderStatus)} className="h-8 w-36 text-xs">
                        {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
                      </Select>
                    )}
                  </Td>
                </tr>
                {open === o.id && (
                  <tr>
                    <Td colSpan={6} className="bg-ivory-200/50">
                      <div className="grid gap-6 py-2 text-sm md:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Items</p>
                          <ul className="mt-1 space-y-0.5">{o.items.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{i.productName} × {i.quantity}</span><span className="tabular-nums">{inr(i.lineTotal)}</span></li>)}</ul>
                          <p className="mt-2 text-xs text-muted">Subtotal {inr(o.subtotal)} · discount {inr(o.discount)} · shipping {inr(o.shipping)}</p>
                          <Link href={`/orders/${o.id}`} className="mt-2 inline-block text-xs text-forest underline">Customer view</Link>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Revenue split</p>
                          <table className="mt-1 w-full text-xs">
                            <thead><tr className="text-muted"><th className="text-left font-normal">Maker</th><th className="text-right font-normal">Gross</th><th className="text-right font-normal">Maker</th><th className="text-right font-normal">Pod</th><th className="text-right font-normal">Platform</th></tr></thead>
                            <tbody>{o.splits.map((s) => <tr key={s.id}><td>{data.makers.find((m) => m.id === s.makerId)?.name}</td><td className="text-right tabular-nums">{inr(s.grossAmount)}</td><td className="text-right tabular-nums">{inr(s.makerShare)}</td><td className="text-right tabular-nums">{inr(s.podShare)}</td><td className="text-right tabular-nums">{inr(s.platformShare)}</td></tr>)}</tbody>
                          </table>
                        </div>
                      </div>
                    </Td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </Table>
      </Panel>
    </div>
  );
}
