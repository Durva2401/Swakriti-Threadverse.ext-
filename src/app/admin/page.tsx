"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAdminData } from "@/lib/hooks/use-admin";
import { adminMetrics } from "@/lib/services/admin-metrics";
import { weeklySeries } from "@/lib/services/workspace";
import { businessRules } from "@/lib/config/business";
import { verificationLabel, verificationTone } from "@/lib/workspace/labels";
import { formatDate, inr } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { PageHeader, Panel, ProgressBar, StatCard, StatGrid } from "@/components/workspace/ui";
import { AreaTrend, SplitDonut } from "@/components/workspace/charts";

export default function AdminOverview() {
  const { data } = useAdminData();
  if (!data) return <Skeleton className="h-[600px] w-full" />;
  const m = adminMetrics(data);
  const queue = data.makers.filter((x) => ["submitted", "under_review"].includes(x.verificationStatus)).slice(0, 5);
  const pendingProducts = data.products.filter((p) => p.status === "pending_review").slice(0, 5);
  const { targetMakers, targetFreelancers } = businessRules.pilot;
  return (
    <div>
      <PageHeader eyebrow="Admin" title="Marketplace overview" description="Health of the marketplace, the verification queue and pilot progress." />
      <StatGrid>
        <StatCard label="Gross merchandise value" value={inr(m.gmv)} hint={`${m.totalOrders} orders · ${m.delivered} delivered`} tone="forest" />
        <StatCard label="Platform revenue" value={inr(m.platform)} hint={`${businessRules.revenueSplit.platformPct}% of eligible value`} />
        <StatCard label="Maker payouts" value={inr(m.makerPayouts)} hint={`${inr(m.makerPaid)} paid (simulated)`} />
        <StatCard label="Pilot completion" value={`${m.pilotCompletion}%`} hint={businessRules.pilot.cluster} />
        <StatCard label="Makers" value={`${m.verified} verified`} hint={`${m.totalMakers} total · ${m.pending} pending applications`} />
        <StatCard label="Active freelancers" value={m.activeFreelancers} hint={`Target ${targetFreelancers}`} />
        <StatCard label="Active pods" value={m.activePods} hint={`${data.pods.length} pods in total`} />
        <StatCard label="Products" value={m.published} hint={`${m.totalProducts} total · ${m.pendingProducts} waiting for review`} />
      </StatGrid>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="GMV, last 8 weeks">
          <AreaTrend data={weeklySeries(data.orders.filter((o) => o.status !== "cancelled"), (o) => o.createdAt, (o) => o.total)} />
        </Panel>
        <Panel title="Revenue split, all eligible sales">
          <SplitDonut maker={m.makerPayouts} pod={m.podPayouts} platform={m.platform} />
        </Panel>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Verification queue" action={<Link href="/admin/makers" className="inline-flex items-center gap-1 text-sm text-forest hover:underline">All <ArrowRight className="h-3.5 w-3.5" /></Link>}>
          {queue.length === 0 ? <p className="text-sm text-muted">No applications waiting.</p> : (
            <ul className="divide-y divide-line">
              {queue.map((a) => (
                <li key={a.id} className="py-2.5">
                  <Link href={`/admin/makers/${a.id}`} className="flex items-center justify-between gap-3 text-sm hover:text-forest">
                    <span className="min-w-0"><span className="block truncate font-medium">{a.name}</span><span className="block truncate text-xs text-muted">{a.craft} · {a.city}{a.submittedAt ? ` · ${formatDate(a.submittedAt, { day: "numeric", month: "short" })}` : ""}</span></span>
                    <Badge tone={verificationTone[a.verificationStatus]}>{verificationLabel[a.verificationStatus]}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Products to review" action={<Link href="/admin/products" className="inline-flex items-center gap-1 text-sm text-forest hover:underline">All <ArrowRight className="h-3.5 w-3.5" /></Link>}>
          {pendingProducts.length === 0 ? <p className="text-sm text-muted">Nothing waiting.</p> : (
            <ul className="divide-y divide-line">
              {pendingProducts.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 py-2.5 text-sm">
                  <span className="truncate">{p.name}</span><span className="shrink-0 tabular-nums text-muted">{inr(p.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Pilot progress" action={<Link href="/admin/pilot" className="inline-flex items-center gap-1 text-sm text-forest hover:underline">Tracker <ArrowRight className="h-3.5 w-3.5" /></Link>}>
          {[
            ["Verified makers", m.verified, targetMakers],
            ["Active freelancers", m.activeFreelancers, targetFreelancers],
            ["Stores launched", m.launched, targetMakers],
          ].map(([label, v, t]) => (
            <div key={label as string} className="mb-4 last:mb-0">
              <div className="flex justify-between text-sm"><span>{label}</span><span className="tabular-nums">{v} / {t}</span></div>
              <ProgressBar value={((v as number) / (t as number)) * 100} className="mt-1.5" tone="gold" />
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}
