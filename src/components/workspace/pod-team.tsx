"use client";

import type { FreelancerProfile, Pod, Task } from "@/lib/types";
import { podStats } from "@/lib/services/workspace";
import { availabilityLabel, roleLabel, roleOrder } from "@/lib/workspace/labels";
import { Badge, Stars } from "@/components/ui/misc";
import { ProgressBar } from "./ui";

const roleTone = { store_ops: "#173d32", content_reach: "#b85c38", finance_pricing: "#8a6d3b" } as const;

/** The three-person pod: profile, role, skills, task count and availability. */
export function PodTeam({ pod, freelancers, tasks }: { pod: Pod; freelancers: FreelancerProfile[]; tasks: Task[] }) {
  const stats = podStats(pod, tasks);
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {roleOrder.map((role) => {
          const m = pod.members.find((x) => x.role === role);
          const f = freelancers.find((x) => x.id === m?.freelancerId);
          const open = tasks.filter((t) => t.podId === pod.id && t.assigneeId === f?.id && t.status !== "completed").length;
          return (
            <article key={role} className="rounded-[6px] border border-line bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: roleTone[role] }}>
                {roleLabel[role]} Manager
              </p>
              {f ? (
                <>
                  <div className="mt-4 flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full font-display text-lg text-ivory" style={{ background: roleTone[role] }} aria-hidden>
                      {f.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-xl text-forest">{f.name}</p>
                      <p className="truncate text-xs text-muted">{f.college}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {f.skills.slice(0, 4).map((s) => (
                      <Badge key={s} tone="sage">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
                    <div>
                      <dt className="text-muted">Open tasks</dt>
                      <dd className="mt-0.5 text-base font-medium tabular-nums">{open}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Done</dt>
                      <dd className="mt-0.5 text-base font-medium tabular-nums">{f.completedTasks}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Availability</dt>
                      <dd className="mt-0.5 font-medium">{availabilityLabel[f.availability]}</dd>
                    </div>
                  </dl>
                  {f.rating > 0 && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                      <Stars value={f.rating} size={12} /> {f.rating.toFixed(1)}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-4 text-sm text-muted">Not assigned yet. The Swakriti team will add someone soon.</p>
              )}
            </article>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 rounded-[6px] border border-line bg-white p-5 sm:grid-cols-4">
        <div>
          <p className="text-xs text-muted">Task completion</p>
          <p className="mt-1 font-display text-2xl text-forest">{stats.completion}%</p>
          <ProgressBar value={stats.completion} className="mt-2" />
        </div>
        <div>
          <p className="text-xs text-muted">Active tasks</p>
          <p className="mt-1 font-display text-2xl text-forest">{stats.active}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Activity this week</p>
          <p className="mt-1 font-display text-2xl text-forest">{stats.weeklyActivity}</p>
          <p className="text-xs text-muted">tasks updated</p>
        </div>
        <div>
          <p className="text-xs text-muted">Performance score</p>
          <p className="mt-1 font-display text-2xl text-forest">{pod.performance ? `${pod.performance}/100` : "New pod"}</p>
        </div>
      </div>
    </div>
  );
}
