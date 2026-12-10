"use client";

import Link from "next/link";
import { CalendarClock, CheckCircle2, ClipboardList, Gauge, IndianRupee, Store } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { useFreelancerCtx } from "@/components/workspace/freelancer-context";
import { freelancerEarnings, isDueSoon } from "@/lib/services/workspace";
import { priorityTone, roleLabel, taskStatusLabel } from "@/lib/workspace/labels";
import { cn, formatDate, inr } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Panel, StatCard, StatGrid } from "@/components/workspace/ui";
import FreelancerOnboardingPage from "./onboarding/page";

export default function FreelancerOverview() {
  const { me, loading, ws } = useFreelancerCtx();
  const podIds = ws?.pods.map((p) => p.id);
  const { data: ledger } = useData((r) => (podIds ? r.listLedger({ podIds }) : Promise.resolve([])), [podIds?.join(",")]);
  if (loading) return <Skeleton className="h-[480px] w-full" />;
  if (!me || me.status !== "active") return <FreelancerOnboardingPage />;
  if (!ws || !ledger) return <Skeleton className="h-[480px] w-full" />;

  const mine = ws.tasks.filter((t) => t.assigneeId === me.id);
  const open = mine.filter((t) => t.status !== "completed");
  const soon = open.filter((t) => isDueSoon(t, 7)).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const earn = freelancerEarnings(ledger, ws.pods, me.id);
  const pod = ws.pods[0];
  const maker = ws.makers.find((m) => m.id === pod?.makerId);
  const perf = ws.pods.length ? Math.round(ws.pods.reduce((s, p) => s + (p.performance || 0), 0) / ws.pods.length) : 0;

  return (
    <div>
      <PageHeader eyebrow={`${roleLabel[me.role]} Manager`} title={`Hi, ${me.name.split(" ")[0]}`} description="Your maker, your pod and what's due next." action={<ButtonLink href="/freelancer/tasks" size="sm">Open task board</ButtonLink>} />
      <StatGrid className="xl:grid-cols-3">
        <StatCard label="Active maker" value={maker?.name ?? "Not assigned"} hint={ws.pods.map((p) => p.name).join(", ") || "You'll be matched to a pod soon"} icon={<Store className="h-5 w-5" />} tone="forest" />
        <StatCard label="Active tasks" value={open.length} hint={`${mine.filter((t) => t.status === "in_review").length} waiting for review`} icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard label="Completed tasks" value={me.completedTasks} hint="All time" icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard label="Upcoming deadlines" value={soon.length} hint="In the next 7 days" icon={<CalendarClock className="h-5 w-5" />} />
        <StatCard label="Total earnings" value={inr(earn.total)} hint={`${inr(earn.pending)} pending · simulated`} icon={<IndianRupee className="h-5 w-5" />} />
        <StatCard label="Performance score" value={perf ? `${perf}/100` : "New"} hint={me.rating ? `Rating ${me.rating.toFixed(1)} / 5` : "Builds as you complete tasks"} icon={<Gauge className="h-5 w-5" />} />
      </StatGrid>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Due soon" action={<Link href="/freelancer/tasks" className="text-sm text-forest hover:underline">All tasks</Link>}>
          {soon.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">Nothing due in the next week.</p>
          ) : (
            <ul className="divide-y divide-line">
              {soon.map((t) => {
                const late = new Date(`${t.dueDate}T23:59:59`) < new Date();
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.title}</p>
                      <p className="text-xs text-muted">{taskStatusLabel[t.status]} · {ws.pods.find((p) => p.id === t.podId)?.name}</p>
                    </div>
                    <span className={cn("shrink-0 text-xs", late ? "font-medium text-terracotta" : "text-muted")}>{late ? "Overdue · " : ""}{formatDate(`${t.dueDate}T10:00:00`, { day: "numeric", month: "short" })}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel title="My open tasks">
          {open.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="divide-y divide-line">
              {open.slice(0, 6).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0 truncate">{t.title}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge tone={priorityTone[t.priority]} className="capitalize">{t.priority}</Badge>
                    <Badge tone="muted">{taskStatusLabel[t.status]}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
