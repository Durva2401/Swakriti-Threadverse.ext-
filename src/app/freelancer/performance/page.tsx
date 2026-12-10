"use client";

import { ActiveOnly } from "@/components/workspace/freelancer-context";
import { podStats, weeklySeries } from "@/lib/services/workspace";
import { PageHeader, Panel, ProgressBar, StatCard, StatGrid } from "@/components/workspace/ui";
import { Bars } from "@/components/workspace/charts";
import { Stars } from "@/components/ui/misc";

export default function PerformancePage() {
  return (
    <ActiveOnly>
      {(me, ws) => {
        const mine = ws.tasks.filter((t) => t.assigneeId === me.id);
        const done = mine.filter((t) => t.status === "completed");
        const onTime = done.filter((t) => !t.dueDate || t.updatedAt.slice(0, 10) <= t.dueDate).length;
        const onTimePct = done.length ? Math.round((onTime / done.length) * 100) : 0;
        const series = weeklySeries(done, (t) => t.updatedAt, () => 1);
        return (
          <div>
            <PageHeader eyebrow="Performance" title="How you're doing" description="Scores are based on on-time delivery, maker reviews of your pod's work, and task completion." />
            <StatGrid>
              <StatCard label="Rating" value={me.rating ? me.rating.toFixed(1) : "New"} hint={<Stars value={me.rating} size={11} />} tone="forest" />
              <StatCard label="Completed tasks" value={me.completedTasks} hint="All time" />
              <StatCard label="On-time delivery" value={done.length ? `${onTimePct}%` : "–"} hint={`${onTime} of ${done.length} in current pods`} />
              <StatCard label="Open tasks" value={mine.length - done.length} />
            </StatGrid>
            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <Panel title="Tasks completed per week">
                <Bars data={series} />
              </Panel>
              <Panel title="Pod performance">
                <ul className="space-y-5">
                  {ws.pods.map((p) => {
                    const s = podStats(p, ws.tasks);
                    return (
                      <li key={p.id}>
                        <div className="flex justify-between text-sm"><span className="font-medium">{p.name}</span><span className="tabular-nums">{p.performance ? `${p.performance}/100` : "New"}</span></div>
                        <ProgressBar value={p.performance} className="mt-1.5" />
                        <p className="mt-1 text-xs text-muted">{s.completion}% of tasks complete · {s.weeklyActivity} updated this week{s.overdue ? ` · ${s.overdue} overdue` : ""}</p>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            </div>
          </div>
        );
      }}
    </ActiveOnly>
  );
}
