"use client";

import { ClipboardList } from "lucide-react";
import type { MakerWithPrivate } from "@/lib/types";
import { useData } from "@/lib/hooks/use-data";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { PageHeader } from "@/components/workspace/ui";
import { TaskBoard } from "@/components/workspace/task-board";

export default function MakerTasksPage() {
  return <VerifiedOnly>{(m) => <Tasks maker={m} />}</VerifiedOnly>;
}

function Tasks({ maker }: { maker: MakerWithPrivate }) {
  const { data } = useData(async (r) => {
    const [pods, freelancers, tasks] = await Promise.all([r.listPods({ makerId: maker.id }), r.listFreelancers(), r.listTasks({ makerId: maker.id })]);
    return { pods, freelancers, tasks };
  }, [maker.id]);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  return (
    <div>
      <PageHeader eyebrow="Tasks" title="Your pod's task board" description="Everything your pod is working on for you. Approve work in review by moving it to Completed, or comment to ask for changes." />
      {data.pods.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-8 w-8" />} title="No pod yet" description="Tasks appear here once your pod is assigned." />
      ) : (
        <TaskBoard tasks={data.tasks} pods={data.pods} freelancers={data.freelancers} makers={[maker]} authorName={maker.name} />
      )}
    </div>
  );
}
