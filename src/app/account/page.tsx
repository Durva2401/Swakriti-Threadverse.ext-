"use client";

import Link from "next/link";
import { ArrowRight, Heart, Package, LayoutDashboard } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { statusLabel, statusTone } from "@/lib/order-status";
import { formatDate, inr } from "@/lib/utils";
import { Badge } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { dashboardFor } from "@/components/site/header";

export default function AccountPage() {
  const { user, mode } = useApp();
  const { data: orders } = useData((r) => r.listOrders(user!.id), [user?.id]);
  const { data: wish } = useData((r) => r.getWishlist(user!.id), [user?.id]);
  if (!user) return null;
  const active = orders?.filter((o) => !["delivered", "cancelled"].includes(o.status)) ?? [];
  const spent = orders?.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0) ?? 0;
  const makersSupported = new Set(orders?.filter((o) => o.status !== "cancelled").flatMap((o) => o.items.map((i) => i.makerId))).size;

  return (
    <div>
      <p className="eyebrow text-terracotta">My account</p>
      <h1 className="mt-2 font-display text-[2.6rem] text-forest">Namaste, {user.fullName.split(" ")[0]}</h1>
      <p className="text-sm text-muted">{user.email} · {user.role}{mode === "demo" && " · demo account"}</p>
      {user.role !== "customer" && (
        <ButtonLink href={dashboardFor[user.role]} className="mt-4" variant="secondary"><LayoutDashboard className="h-4 w-4" /> Open {user.role} dashboard</ButtonLink>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Orders placed" value={String(orders?.length ?? "–")} />
        <Stat label="Makers supported" value={String(makersSupported || 0)} />
        <Stat label="Spent on handmade" value={inr(spent)} />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="rounded-[4px] border border-line bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl text-forest"><Package className="h-5 w-5" /> On the way</h2>
            <Link href="/account/orders" className="text-sm text-forest hover:underline">All orders</Link>
          </div>
          {active.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Nothing in transit right now.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {active.map((o) => (
                <li key={o.id}>
                  <Link href={`/orders/${o.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-forest">
                    <span>
                      <span className="block text-sm font-medium">{o.orderNumber}</span>
                      <span className="text-xs text-muted">{formatDate(o.createdAt)} · {o.items.length} {o.items.length === 1 ? "item" : "items"}</span>
                    </span>
                    <Badge tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-[4px] border border-line bg-white p-6">
          <h2 className="flex items-center gap-2 font-display text-2xl text-forest"><Heart className="h-5 w-5" /> Wishlist</h2>
          <p className="mt-3 text-sm text-muted">{wish?.length ? `${wish.length} saved ${wish.length === 1 ? "piece" : "pieces"}.` : "Nothing saved yet."}</p>
          <Link href="/account/wishlist" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline">
            View wishlist <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[4px] border border-line bg-white/70 p-5">
      <p className="font-display text-4xl text-forest">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}
