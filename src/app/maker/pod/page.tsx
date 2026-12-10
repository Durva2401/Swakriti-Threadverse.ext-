"use client";

import { useState } from "react";
import { HandHelping, Users } from "lucide-react";
import type { FreelancerRole, Maker, MakerWithPrivate } from "@/lib/types";
import { useData } from "@/lib/hooks/use-data";
import { roleLabel, roleOrder } from "@/lib/workspace/labels";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/workspace/ui";
import { PodTeam } from "@/components/workspace/pod-team";
import { TaskFormDialog } from "@/components/workspace/task-board";

const helpIdeas: Record<FreelancerRole, string> = {
  store_ops: "Listings, stock updates, packing and order operations",
  content_reach: "Product photos, reels, captions and your story",
  finance_pricing: "Costing, pricing, GST basics and payout checks",
};

export default function MakerPodPage() {
  return <VerifiedOnly>{(m) => <MyPod maker={m} />}</VerifiedOnly>;
}

function MyPod({ maker }: { maker: MakerWithPrivate }) {
  const { data } = useData(async (r) => {
    const [pods, freelancers, tasks] = await Promise.all([r.listPods({ makerId: maker.id }), r.listFreelancers(), r.listTasks({ makerId: maker.id })]);
    return { pod: pods[0] ?? null, freelancers, tasks };
  }, [maker.id]);
  const [ask, setAsk] = useState<FreelancerRole | null>(null);
  if (!data) return <Skeleton className="h-[420px] w-full" />;
  if (!data.pod) {
    return (
      <div>
        <PageHeader eyebrow="My pod" title="Your three-person team" />
        <EmptyState icon={<Users className="h-8 w-8" />} title="Your pod is being formed" description="The Swakriti team matches you with a Store & Operations, a Content & Reach and a Finance & Pricing manager. You'll be notified as soon as they're assigned." />
      </div>
    );
  }
  return (
    <div>
      <PageHeader eyebrow="My pod" title={data.pod.name} description="Your dedicated team of trained student freelancers. Ask them for help any time; requests land on their task board." />
      <PodTeam pod={data.pod} freelancers={data.freelancers} tasks={data.tasks} />
      <Panel title="Request assistance" className="mt-6" description="Pick who should help. You can follow progress on your task board.">
        <div className="grid gap-3 md:grid-cols-3">
          {roleOrder.map((r) => (
            <button key={r} onClick={() => setAsk(r)} className="rounded-[6px] border border-line p-4 text-left hover:border-forest/50 hover:bg-sage/30">
              <HandHelping className="h-5 w-5 text-terracotta" />
              <p className="mt-2 font-medium">{roleLabel[r]}</p>
              <p className="mt-0.5 text-sm text-muted">{helpIdeas[r]}</p>
            </button>
          ))}
        </div>
        <Button variant="link" className="mt-3" onClick={() => setAsk("store_ops")}>Or create a general request</Button>
      </Panel>
      {ask && (
        <TaskFormDialog
          open
          onClose={() => setAsk(null)}
          pods={[data.pod]}
          freelancers={data.freelancers}
          makers={[maker as Maker]}
          defaultPod={data.pod.id}
          defaultRole={ask}
        />
      )}
    </div>
  );
}
