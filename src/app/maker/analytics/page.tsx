"use client";

import type { MakerWithPrivate } from "@/lib/types";
import { useData } from "@/lib/hooks/use-data";
import { makerEarnings, weeklySeries } from "@/lib/services/workspace";
import { statusLabel } from "@/lib/order-status";
import { inr } from "@/lib/utils";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { Skeleton, Stars } from "@/components/ui/misc";
import { PageHeader, Panel, ProgressBar, StatCard, StatGrid } from "@/components/workspace/ui";
import { AreaTrend, Bars } from "@/components/workspace/charts";

export default function MakerAnalyticsPage() {
  return <VerifiedOnly>{(m) => <Analytics maker={m} />}</VerifiedOnly>;
}

function Analytics({ maker }: { maker: MakerWithPrivate }) {
  const { data } = useData(async (r) => {
    const [ledger, orders, products, reviews] = await Promise.all([
      r.listLedger({ makerId: maker.id }),
      r.listMakerOrders(maker.id),
      r.listMakerProducts(maker.id),
      r.listReviews({ makerId: maker.id }),
    ]);
    return { ledger, orders, products, reviews };
  }, [maker.id]);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const e = makerEarnings(data.ledger);
  const live = data.orders.filter((o) => o.status !== "cancelled");
  const items = live.flatMap((o) => o.items.filter((i) => i.makerId === maker.id));
  const units = items.reduce((s, i) => s + i.quantity, 0);
  const top = Object.values(
    items.reduce<Record<string, { name: string; units: number; revenue: number }>>((acc, i) => {
      acc[i.productId] ??= { name: i.productName, units: 0, revenue: 0 };
      acc[i.productId].units += i.quantity;
      acc[i.productId].revenue += i.lineTotal;
      return acc;
    }, {}),
  ).sort((a, b) => b.revenue - a.revenue);
  const rating = data.reviews.length ? data.reviews.reduce((s, r) => s + r.rating, 0) / data.reviews.length : 0;
  const statuses = (["placed", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const).map((s) => ({
    label: statusLabel[s].replace("Order ", ""),
    value: data.orders.filter((o) => o.status === s).length,
  }));
  return (
    <div>
      <PageHeader eyebrow="Analytics" title="How your shop is doing" />
      <StatGrid>
        <StatCard label="Revenue" value={inr(e.gross)} hint="Eligible item value" />
        <StatCard label="Units sold" value={units} hint={`${live.length} orders`} />
        <StatCard label="Average order" value={inr(live.length ? e.gross / live.length : 0)} hint="Your items only" />
        <StatCard label="Rating" value={rating ? rating.toFixed(1) : "–"} hint={<span className="inline-flex items-center gap-1.5"><Stars value={rating} size={11} /> {data.reviews.length} reviews</span>} />
      </StatGrid>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Weekly sales">
          <AreaTrend data={weeklySeries(data.ledger.filter((r) => r.orderStatus !== "cancelled"), (r) => r.createdAt, (r) => r.grossAmount)} />
        </Panel>
        <Panel title="Orders by status">
          <Bars data={statuses} />
        </Panel>
      </div>
      <Panel title="Top products" className="mt-6">
        {top.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">No sales yet.</p>
        ) : (
          <ul className="space-y-4">
            {top.slice(0, 6).map((t) => (
              <li key={t.name}>
                <div className="flex justify-between text-sm"><span className="font-medium">{t.name}</span><span className="tabular-nums">{inr(t.revenue)} · {t.units} sold</span></div>
                <ProgressBar value={(t.revenue / top[0].revenue) * 100} className="mt-1.5" tone="gold" />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-5 text-xs text-muted">{data.products.filter((p) => p.stock <= 2 && p.status !== "draft").length} products are low on stock.</p>
      </Panel>
    </div>
  );
}
