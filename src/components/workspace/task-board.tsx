"use client";

import { useMemo, useRef, useState } from "react";
import { CalendarDays, Link2, MessageSquare, Paperclip, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import type { FreelancerProfile, Maker, Pod, Task, TaskPriority, TaskStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { cn, formatDate } from "@/lib/utils";
import { priorityTone, roleLabel, taskColumns, taskStatusLabel } from "@/lib/workspace/labels";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export interface TaskBoardProps {
  tasks: Task[];
  pods: Pod[];
  freelancers: FreelancerProfile[];
  makers: Maker[];
  authorName: string;
  canCreate?: boolean;
  /** freelancer id: their cards get a marker and the "Only mine" filter */
  me?: string | null;
}

const isOverdue = (t: Task) => !!t.dueDate && t.status !== "completed" && new Date(`${t.dueDate}T23:59:59`) < new Date();

export function TaskBoard({ tasks, pods, freelancers, makers, authorName, canCreate = true, me }: TaskBoardProps) {
  const { repo } = useApp();
  const [open, setOpen] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [podFilter, setPodFilter] = useState("all");
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);

  const shown = tasks.filter((t) => (onlyMine && me ? t.assigneeId === me : true) && (podFilter === "all" || t.podId === podFilter));
  const fl = (id: string | null) => freelancers.find((f) => f.id === id);
  const current = open ? tasks.find((t) => t.id === open.id) ?? open : null;

  async function move(id: string, status: TaskStatus) {
    const t = tasks.find((x) => x.id === id);
    if (!t || t.status === status) return;
    try {
      await repo.updateTaskStatus(id, status);
      toast.success(`Moved to ${taskStatusLabel[status]}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't move the task");
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {pods.length > 1 && (
          <Select aria-label="Filter by pod" value={podFilter} onChange={(e) => setPodFilter(e.target.value)} className="h-9 w-auto text-sm">
            <option value="all">All pods</option>
            {pods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}
        {me && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-forest" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
            Only my tasks
          </label>
        )}
        <p className="text-sm text-muted">Drag cards between columns, or open a task to change its status.</p>
        {canCreate && pods.length > 0 && (
          <Button size="sm" className="ml-auto" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New task
          </Button>
        )}
      </div>

      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 xl:grid xl:grid-cols-4 xl:overflow-visible">
        {taskColumns.map((col) => {
          const items = shown.filter((t) => t.status === col);
          return (
            <section
              key={col}
              aria-label={taskStatusLabel[col]}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col);
              }}
              onDragLeave={() => setOver((o) => (o === col ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                if (dragId) move(dragId, col);
                setDragId(null);
              }}
              className={cn(
                "w-[280px] shrink-0 snap-start rounded-[6px] border bg-ivory-200/60 p-3 transition-colors xl:w-auto",
                over === col ? "border-forest bg-sage/50" : "border-line",
              )}
            >
              <header className="mb-3 flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-charcoal">{taskStatusLabel[col]}</h3>
                <span className="rounded-full bg-white px-2 text-xs tabular-nums text-muted">{items.length}</span>
              </header>
              <ul className="space-y-2.5">
                {items.map((t) => {
                  const a = fl(t.assigneeId);
                  return (
                    <li key={t.id}>
                      <button
                        draggable
                        onDragStart={() => setDragId(t.id)}
                        onDragEnd={() => setDragId(null)}
                        onClick={() => setOpen(t)}
                        className={cn(
                          "w-full rounded-[6px] border bg-white p-3.5 text-left shadow-[0_1px_0_rgba(0,0,0,0.03)] transition hover:border-forest/40",
                          me && t.assigneeId === me ? "border-l-[3px] border-l-terracotta border-line" : "border-line",
                          dragId === t.id && "opacity-50",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium leading-snug text-charcoal">{t.title}</p>
                          <Badge tone={priorityTone[t.priority]} className="shrink-0 capitalize">
                            {t.priority}
                          </Badge>
                        </div>
                        {pods.length > 1 && <p className="mt-1 text-xs text-muted">{pods.find((p) => p.id === t.podId)?.name}</p>}
                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                          {t.dueDate && (
                            <span className={cn("inline-flex items-center gap-1", isOverdue(t) && "font-medium text-terracotta")}>
                              <CalendarDays className="h-3.5 w-3.5" />
                              {formatDate(`${t.dueDate}T10:00:00`, { day: "numeric", month: "short" })}
                              {isOverdue(t) && " · overdue"}
                            </span>
                          )}
                          {t.deliverables.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="h-3.5 w-3.5" />
                              {t.deliverables.length}
                            </span>
                          )}
                          {a && (
                            <span className="ml-auto flex items-center gap-1.5">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-forest text-[0.6rem] text-ivory">{a.initials}</span>
                              {a.name.split(" ")[0]}
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
                {items.length === 0 && <li className="rounded-[6px] border border-dashed border-line px-3 py-6 text-center text-xs text-muted">Nothing here</li>}
              </ul>
            </section>
          );
        })}
      </div>

      {creating && (
        <TaskFormDialog open onClose={() => setCreating(false)} pods={pods} freelancers={freelancers} makers={makers} defaultPod={podFilter !== "all" ? podFilter : pods[0]?.id} />
      )}
      {current && (
        <TaskDetailDialog
          task={current}
          onClose={() => setOpen(null)}
          pods={pods}
          freelancers={freelancers}
          makers={makers}
          authorName={authorName}
          onMove={(s) => move(current.id, s)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function TaskFormDialog({
  open,
  onClose,
  pods,
  freelancers,
  makers,
  task,
  defaultPod,
  defaultRole,
}: {
  open: boolean;
  onClose: () => void;
  pods: Pod[];
  freelancers: FreelancerProfile[];
  makers: Maker[];
  task?: Task;
  defaultPod?: string;
  defaultRole?: string;
}) {
  const { repo } = useApp();
  const [podId, setPodId] = useState(task?.podId ?? defaultPod ?? pods[0]?.id ?? "");
  const pod = pods.find((p) => p.id === podId);
  const initialAssignee = task?.assigneeId ?? pod?.members.find((m) => m.role === defaultRole)?.freelancerId ?? "";
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    assigneeId: initialAssignee,
    priority: (task?.priority ?? "medium") as TaskPriority,
    dueDate: task?.dueDate ?? "",
  });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.title.trim().length < 3) return toast.error("Give the task a short title");
    if (!pod?.makerId) return toast.error("This pod isn't assigned to a maker yet");
    setSaving(true);
    try {
      await repo.saveTask(
        {
          podId,
          makerId: pod.makerId,
          assigneeId: form.assigneeId || null,
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          dueDate: form.dueDate || null,
        },
        task?.id,
      );
      toast.success(task ? "Task updated" : "Task created");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the task");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={task ? "Edit task" : "New task"} description={pod?.makerId ? `For ${makers.find((m) => m.id === pod.makerId)?.name ?? "the maker"}` : undefined}>
      <form onSubmit={save} className="space-y-4 px-6 py-5">
        {!task && pods.length > 1 && (
          <Field label="Pod" htmlFor="t-pod">
            <Select id="t-pod" value={podId} onChange={(e) => setPodId(e.target.value)}>
              {pods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Title" htmlFor="t-title">
          <Input id="t-title" value={form.title} onChange={set("title")} placeholder="e.g. Shoot the new mug collection" />
        </Field>
        <Field label="Description" htmlFor="t-desc">
          <Textarea id="t-desc" value={form.description} onChange={set("description")} placeholder="What does done look like?" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Assign to" htmlFor="t-assignee">
            <Select id="t-assignee" value={form.assigneeId} onChange={set("assigneeId")}>
              <option value="">Unassigned</option>
              {pod?.members.map((m) => {
                const f = freelancers.find((x) => x.id === m.freelancerId);
                return (
                  <option key={m.role} value={m.freelancerId}>
                    {f?.name ?? m.freelancerId} · {roleLabel[m.role]}
                  </option>
                );
              })}
            </Select>
          </Field>
          <Field label="Priority" htmlFor="t-priority">
            <Select id="t-priority" value={form.priority} onChange={set("priority")}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </Field>
          <Field label="Deadline" htmlFor="t-due">
            <Input id="t-due" type="date" value={form.dueDate} onChange={set("dueDate")} />
          </Field>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {task ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export { TaskFormDialog };

// ---------------------------------------------------------------------------

function TaskDetailDialog({
  task,
  onClose,
  pods,
  freelancers,
  makers,
  authorName,
  onMove,
}: {
  task: Task;
  onClose: () => void;
  pods: Pod[];
  freelancers: FreelancerProfile[];
  makers: Maker[];
  authorName: string;
  onMove: (s: TaskStatus) => void;
}) {
  const { repo, user } = useApp();
  const [editing, setEditing] = useState(false);
  const { data: comments } = useData((r) => r.listTaskComments(task.id), [task.id]);
  const [comment, setComment] = useState("");
  const [link, setLink] = useState({ name: "", url: "" });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const assignee = freelancers.find((f) => f.id === task.assigneeId);
  const pod = pods.find((p) => p.id === task.podId);
  const maker = makers.find((m) => m.id === task.makerId);
  const sortedComments = useMemo(() => comments ?? [], [comments]);

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    try {
      await repo.addTaskComment(task.id, authorName, comment.trim());
      setComment("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't post the comment");
    } finally {
      setBusy(false);
    }
  }

  async function addLink(e: React.FormEvent) {
    e.preventDefault();
    if (!/^https?:\/\//.test(link.url)) return toast.error("Paste a full link starting with https://");
    setBusy(true);
    try {
      await repo.addDeliverable(task.id, { name: link.name.trim() || link.url, url: link.url, storagePath: null, addedBy: authorName });
      setLink({ name: "", url: "" });
      toast.success("Deliverable added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add the link");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    if (!user) return;
    setBusy(true);
    try {
      const up = await repo.uploadFile(user.id, "deliverable", file, task.podId);
      await repo.addDeliverable(task.id, { name: up.name, url: up.url, storagePath: up.path, addedBy: authorName });
      toast.success(repo.mode === "demo" ? "File recorded (demo mode keeps the file name only)" : "File uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function openDeliverable(d: Task["deliverables"][number]) {
    if (d.url) return window.open(d.url, "_blank", "noopener");
    if (d.storagePath) {
      const url = await repo.getPrivateFileUrl("deliverable", d.storagePath).catch(() => null);
      if (url) return window.open(url, "_blank", "noopener");
    }
    toast("In demo mode only the file name is kept.");
  }

  if (editing) {
    return <TaskFormDialog open onClose={() => setEditing(false)} pods={pods} freelancers={freelancers} makers={makers} task={task} />;
  }

  return (
    <Dialog open onClose={onClose} title={task.title} description={[pod?.name, maker?.name].filter(Boolean).join(" · ")} className="max-w-2xl">
      <div className="space-y-6 px-6 py-5">
        <div className="flex flex-wrap items-center gap-3">
          <Select aria-label="Status" value={task.status} onChange={(e) => onMove(e.target.value as TaskStatus)} className="h-9 w-auto text-sm">
            {taskColumns.map((s) => (
              <option key={s} value={s}>
                {taskStatusLabel[s]}
              </option>
            ))}
          </Select>
          <Badge tone={priorityTone[task.priority]} className="capitalize">
            {task.priority} priority
          </Badge>
          {task.dueDate && (
            <span className={cn("inline-flex items-center gap-1 text-sm", isOverdue(task) ? "text-terracotta" : "text-muted")}>
              <CalendarDays className="h-4 w-4" /> Due {formatDate(`${task.dueDate}T10:00:00`)}
            </span>
          )}
          <Button variant="outline" size="sm" className="ml-auto" onClick={() => setEditing(true)}>
            Edit
          </Button>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Assigned to</p>
          <p className="mt-1 text-sm">{assignee ? `${assignee.name} · ${roleLabel[assignee.role]}` : "Unassigned"}</p>
          {task.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-charcoal">{task.description}</p>}
        </div>

        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
            <Paperclip className="h-3.5 w-3.5" /> Deliverables
          </p>
          <ul className="mt-2 space-y-1.5">
            {task.deliverables.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 rounded-[6px] border border-line bg-white px-3 py-2 text-sm">
                <button onClick={() => openDeliverable(d)} className="min-w-0 truncate text-left font-medium text-forest hover:underline">
                  {d.name}
                </button>
                <span className="shrink-0 text-xs text-muted">
                  {d.addedBy} · {formatDate(d.addedAt, { day: "numeric", month: "short" })}
                </span>
              </li>
            ))}
            {task.deliverables.length === 0 && <li className="text-sm text-muted">No deliverables yet.</li>}
          </ul>
          <form onSubmit={addLink} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input aria-label="Deliverable name" placeholder="Name (optional)" value={link.name} onChange={(e) => setLink((l) => ({ ...l, name: e.target.value }))} className="h-9 sm:w-40" />
            <Input aria-label="Link" placeholder="https://drive.google.com/…" value={link.url} onChange={(e) => setLink((l) => ({ ...l, url: e.target.value }))} className="h-9" />
            <Button type="submit" size="sm" variant="secondary" disabled={busy || !link.url}>
              <Link2 className="h-4 w-4" /> Add link
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Upload
            </Button>
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
          </form>
        </div>

        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
            <MessageSquare className="h-3.5 w-3.5" /> Comments
          </p>
          <ul className="mt-2 space-y-3">
            {sortedComments.map((c) => (
              <li key={c.id} className="rounded-[6px] bg-ivory-200/70 px-3.5 py-2.5 text-sm">
                <p className="text-xs text-muted">
                  <span className="font-medium text-charcoal">{c.authorName}</span> · {formatDate(c.createdAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </p>
                <p className="mt-1 whitespace-pre-line">{c.body}</p>
              </li>
            ))}
            {sortedComments.length === 0 && <li className="text-sm text-muted">No comments yet.</li>}
          </ul>
          <form onSubmit={addComment} className="mt-3 flex gap-2">
            <Input aria-label="Add a comment" placeholder="Add a comment" value={comment} onChange={(e) => setComment(e.target.value)} className="h-10" />
            <Button type="submit" size="sm" disabled={busy || !comment.trim()} className="h-10">
              Post
            </Button>
          </form>
        </div>
      </div>
    </Dialog>
  );
}
