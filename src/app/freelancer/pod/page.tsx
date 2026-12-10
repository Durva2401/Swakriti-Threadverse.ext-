"use client";

import { Users } from "lucide-react";
import { ActiveOnly } from "@/components/workspace/freelancer-context";
import { EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/workspace/ui";
import { PodTeam } from "@/components/workspace/pod-team";

export default function FreelancerPodPage() {
  return (
    <ActiveOnly>
      {(me, ws) => (
        <div>
          <PageHeader eyebrow="My pod" title={ws.pods.length > 1 ? "Your pods" : ws.pods[0]?.name ?? "My pod"} description="Every maker gets one dedicated pod: Store & Operations, Content & Reach, and Finance & Pricing." />
          {ws.pods.length === 0 && <EmptyState icon={<Users className="h-8 w-8" />} title="Not in a pod yet" description="The Swakriti team will match you with two teammates and a maker. You'll get a notification." />}
          <div className="space-y-10">
            {ws.pods.map((p) => (
              <section key={p.id}>
                {ws.pods.length > 1 && <h2 className="mb-3 font-display text-2xl text-forest">{p.name} · {ws.makers.find((m) => m.id === p.makerId)?.name}</h2>}
                <PodTeam pod={p} freelancers={ws.freelancers} tasks={ws.tasks} />
              </section>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted">Signed in as {me.name}.</p>
        </div>
      )}
    </ActiveOnly>
  );
}
