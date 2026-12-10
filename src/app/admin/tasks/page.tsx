"use client";

import { useState } from "react";
import type { TaskStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { priorityTone, taskColumns, taskStatusLabel } from "@/lib/workspace/labels";
import { cn, formatDate } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Select } from "@/components/ui/form";
import { PageHeader, Panel, StatCard, StatGrid, Table, Td, Th } from "@/components/workspace/ui";
import { TaskBoard } from "@/components/workspace/task-board";

export default function AdminTasksPage() {
  const { user } = useApp();
  const { data } = useData(async (r) => {
    const [tasks, pods, freelancers, makers] = await Promise.all([r.listTasks(), r.listPods(), r.listFreelancers(), r.listAllMakers()]);
    return { tasks, pods, freelancers, makers };
  });
  const [view, setView] = useState<"table" | "board">("table");
  const [pod, setPod] = useState("all");
  const [status, setStatus] = useState<"all" | "overdue" | TaskStatus>("all");
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const overdue = (t: (typeof data.tasks)[number]) => !!t.dueDate && t.status !== "completed" && new Date(`${t.dueDate}T23:59:59`) < new Date();
  const shown = data.tasks
    .filter((t) => pod === "all" || t.podId === pod)
    .filter((t) => status === "all" || (status === "overdue" ? overdue(t) : t.status === status));
  return (
    <div>
      <PageHeader eyebrow="Tasks" title="Task monitoring" description="Every pod task across the marketplace." />
      <StatGrid className="mb-6">
        {taskColumns.map((c) => <StatCard key={c} label={taskStatusLabel[c]} value={data.tasks.filter((t) => t.status === c).length} />)}
      </StatGrid>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select aria-label="Pod" value={pod} onChange={(e) => setPod(e.target.value)} className="h-9 w-auto text-sm">
          <option value="all">All pods</option>
          {data.pods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        {view === "table" && (
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-9 w-auto text-sm">
            <option value="all">All statuses</option>
            <option value="overdue">Overdue ({data.tasks.filter(overdue).length})</option>
            {taskColumns.map((c) => <option key={c} value={c}>{taskStatusLabel[c]}</option>)}
          </Select>
        )}
        <div className="ml-auto flex rounded-[6px] border border-line bg-white p-0.5 text-sm">
          {(["table", "board"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={cn("rounded px-3 py-1.5 capitalize", view === v ? "bg-forest text-ivory" : "text-muted")}>{v}</button>)}
        </div>
      </div>
      {view === "board" ? (
        <TaskBoard tasks={shown} pods={data.pods.filter((p) => (pod === "all" || p.id === pod) && p.makerId)} freelancers={data.freelancers} makers={data.makers} authorName={user?.fullName ?? "Swakriti team"} />
      ) : (
        <Panel>
          <Table>
            <thead><tr><Th>Task</Th><Th>Pod · maker</Th><Th>Assignee</Th><Th>Priority</Th><Th>Due</Th><Th>Status</Th></tr></thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id}>
                  <Td className="max-w-[280px]"><span className="font-medium">{t.title}</span><span className="block truncate text-xs text-muted">{t.description}</span></Td>
                  <Td className="text-xs">{data.pods.find((p) => p.id === t.podId)?.name}<span className="block text-muted">{data.makers.find((m) => m.id === t.makerId)?.name}</span></Td>
                  <Td>{data.freelancers.find((f) => f.id === t.assigneeId)?.name ?? <span className="text-muted">Unassigned</span>}</Td>
                  <Td><Badge tone={priorityTone[t.priority]} className="capitalize">{t.priority}</Badge></Td>
                  <Td className={overdue(t) ? "font-medium text-terracotta" : ""}>{t.dueDate ? formatDate(`${t.dueDate}T10:00:00`, { day: "numeric", month: "short" }) : "–"}</Td>
                  <Td><Badge tone={t.status === "completed" ? "forest" : "muted"}>{taskStatusLabel[t.status]}</Badge></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Panel>
      )}
    </div>
  );
}
