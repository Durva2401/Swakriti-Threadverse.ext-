"use client";

import { useAdminData } from "@/lib/hooks/use-admin";
import { adminMetrics } from "@/lib/services/admin-metrics";
import { weeklySeries } from "@/lib/services/workspace";
import { businessRules } from "@/lib/config/business";
import { roleLabel, roleOrder } from "@/lib/workspace/labels";
import { Skeleton } from "@/components/ui/misc";
import { PageHeader, Panel, ProgressBar, SimulatedNote, StatCard, StatGrid } from "@/components/workspace/ui";
import { AreaTrend, Bars } from "@/components/workspace/charts";

export default function PilotPage() {
  const { data } = useAdminData();
  if (!data) return <Skeleton className="h-[600px] w-full" />;
  const m = adminMetrics(data);
  const { targetMakers, targetFreelancers, cluster } = businessRules.pilot;
  const goals = [
    { label: "Makers onboarded (verified)", value: m.verified, target: targetMakers },
    { label: "Student freelancers active", value: m.activeFreelancers, target: targetFreelancers },
    { label: "Active pods", value: m.activePods, target: targetMakers },
    { label: "Stores launched", value: m.launched, target: targetMakers },
  ];
  const funnel = [
    { label: "Applied", value: data.makers.filter((x) => x.verificationStatus !== "draft").length },
    { label: "Verified", value: m.verified },
    { label: "Pod", value: m.activePods },
    { label: "Launched", value: m.launched },
    { label: "Selling", value: new Set(data.ledger.map((r) => r.makerId)).size },
  ];
  const fl = roleOrder.map((r) => ({ label: roleLabel[r].split(" ")[0], value: data.freelancers.filter((f) => f.role === r && f.status === "active").length }));
  return (
    <div>
      <PageHeader eyebrow="Pilot" title="Pilot tracker" description={`${cluster}: ${targetMakers} verified makers supported by ${targetFreelancers} student freelancers.`} />
      <StatGrid>
        <StatCard label="Pilot completion" value={`${m.pilotCompletion}%`} hint="Weighted: makers 40%, freelancers 30%, launches 30%" tone="forest" />
        <StatCard label="Products published" value={m.published} />
        <StatCard label="Orders completed" value={m.delivered} hint={`${m.totalOrders} placed`} />
        <StatCard label="GMV" value={`₹${m.gmv.toLocaleString("en-IN")}`} />
      </StatGrid>
      <Panel title="Targets" className="mt-6">
        <div className="grid gap-6 md:grid-cols-2">
          {goals.map((g) => (
            <div key={g.label}>
              <div className="flex items-baseline justify-between"><span className="text-sm">{g.label}</span><span className="font-display text-2xl text-forest">{g.value}<span className="text-base text-muted"> / {g.target}</span></span></div>
              <ProgressBar value={(g.value / g.target) * 100} className="mt-2 h-2.5" tone={g.value >= g.target ? "forest" : "gold"} />
            </div>
          ))}
        </div>
      </Panel>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Maker funnel"><Bars data={funnel} color="#173D32" /></Panel>
        <Panel title="Active freelancers by role"><Bars data={fl} color="#C6A46A" /></Panel>
      </div>
      <Panel title="Orders per week" className="mt-6">
        <AreaTrend data={weeklySeries(data.orders, (o) => o.createdAt, () => 1)} money={false} />
      </Panel>
      <div className="mt-6"><SimulatedNote>Pilot figures include the illustrative demo makers, freelancers and orders seeded for the prototype.</SimulatedNote></div>
    </div>
  );
}
