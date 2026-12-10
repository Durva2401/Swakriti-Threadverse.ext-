"use client";

import { ActiveOnly } from "@/components/workspace/freelancer-context";
import { PageHeader } from "@/components/workspace/ui";
import { TaskBoard } from "@/components/workspace/task-board";

export default function FreelancerTasksPage() {
  return (
    <ActiveOnly>
      {(me, ws) => (
        <div>
          <PageHeader eyebrow="Tasks" title="Task board" description="Create and update tasks in your maker's workspace. Upload deliverables and move work to In review when it's ready for the maker." />
          <TaskBoard tasks={ws.tasks} pods={ws.pods.filter((p) => p.makerId)} freelancers={ws.freelancers} makers={ws.makers} authorName={me.name} me={me.id} />
        </div>
      )}
    </ActiveOnly>
  );
}
