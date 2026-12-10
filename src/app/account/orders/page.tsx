"use client";

import Link from "next/link";
import { useState } from "react";
import { Package } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { statusLabel, statusTone } from "@/lib/order-status";
import type { OrderStatus } from "@/lib/types";
import { cn, formatDate, inr } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { Badge, EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

const filters: (OrderStatus | "all" | "active")[] = ["all", "active", "delivered", "cancelled"];

export default function OrdersPage() {
  const { user } = useApp();
  const { data: orders, loading, error, reload } = useData((r) => r.listOrders(user!.id), [user?.id]);
  const [f, setF] = useState<(typeof filters)[number]>("all");

  const list = (orders ?? []).filter((o) =>
    f === "all" ? true : f === "active" ? !["delivered", "cancelled"].includes(o.status) : o.status === f,
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-[2.4rem] text-forest">Order history</h1>
        <div className="flex gap-2">
          {filters.map((x) => (
            <button key={x} onClick={() => setF(x)} aria-pressed={f === x} className={cn("rounded-full border px-3 py-1 text-sm capitalize", f === x ? "border-forest bg-forest text-ivory" : "border-line bg-white")}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6">
        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={<Package className="h-8 w-8" />} title={orders?.length ? "No orders in this view" : "No orders yet"} description="When you buy something handmade, you can track it here." action={<ButtonLink href="/shop">Start shopping</ButtonLink>} />
        ) : (
          <ul className="space-y-4">
            {list.map((o) => (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className="flex flex-col gap-4 rounded-[4px] border border-line bg-white p-5 transition-shadow hover:shadow-md sm:flex-row sm:items-center">
                  <div className="flex -space-x-3">
                    {o.items.slice(0, 3).map((i) => (
                      <span key={i.id} className="h-16 w-14 overflow-hidden rounded-[3px] border-2 border-white">
                        <CraftArt art={i.art} label={i.productName} framed={false} />
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{o.orderNumber}</p>
                    <p className="truncate text-sm text-muted">{o.items.map((i) => i.productName).join(", ")}</p>
                    <p className="text-xs text-muted">{formatDate(o.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
                    <Badge tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge>
                    <span className="font-semibold">{inr(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
