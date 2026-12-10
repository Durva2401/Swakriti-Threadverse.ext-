"use client";

import { useState } from "react";
import { Plus, Wand2 } from "lucide-react";
import { toast } from "sonner";
import type { FreelancerProfile, FreelancerRole, MakerWithPrivate, Pod } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { matchPod, podStats } from "@/lib/services/workspace";
import { roleLabel, roleOrder } from "@/lib/workspace/labels";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { PageHeader, Panel, ProgressBar } from "@/components/workspace/ui";

export default function AdminPodsPage() {
  const { repo } = useApp();
  const { data } = useData(async (r) => {
    const [pods, freelancers, makers, tasks] = await Promise.all([r.listPods(), r.listFreelancers(), r.listAllMakers(), r.listTasks()]);
    return { pods, freelancers, makers, tasks };
  });
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  if (!data) return <Skeleton className="h-[600px] w-full" />;
  const unpodded = data.makers.filter((m) => m.verificationStatus === "approved" && !data.pods.some((p) => p.makerId === m.id));
  const active = data.freelancers.filter((f) => f.status === "active");
  const preview = matchPod(data.freelancers, data.pods);

  async function auto(m: MakerWithPrivate) {
    setBusy(m.id);
    try {
      const p = await repo.autoAssignPod(m.id);
      toast.success(`${p.name} created for ${m.name}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't auto-assign");
    } finally {
      setBusy(null);
    }
  }

  async function act(fn: () => Promise<void>, ok: string) {
    try {
      await fn();
      toast.success(ok);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the pod");
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Pods" title="Freelance pods" description="Every verified maker gets one pod: Store & Operations, Content & Reach, and Finance & Pricing." action={<Button size="sm" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Create pod</Button>} />

      {unpodded.length > 0 && (
        <Panel title="Verified makers without a pod" className="mb-6" description={preview.missing.length ? `Auto-assign can't fill: ${preview.missing.map((r) => roleLabel[r]).join(", ")}. Approve more freelancers or assign manually.` : `Next auto-assign would pick ${roleOrder.map((r) => preview.picks[r]?.name).join(", ")}.`}>
          <ul className="divide-y divide-line">
            {unpodded.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span><span className="font-medium">{m.name}</span> <span className="text-muted">· {m.craft}, {m.city}</span></span>
                <Button size="sm" onClick={() => auto(m)} loading={busy === m.id} disabled={preview.missing.length > 0}><Wand2 className="h-4 w-4" /> Auto-assign</Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {data.pods.map((p) => {
          const s = podStats(p, data.tasks);
          const maker = data.makers.find((m) => m.id === p.makerId);
          return (
            <Panel key={p.id} title={p.name} description={maker ? `${maker.name} · ${maker.craft}` : "No maker assigned"} action={<Badge tone={p.status === "active" ? "forest" : p.status === "forming" ? "gold" : "muted"} className="capitalize">{p.status}</Badge>}>
              <div className="grid gap-3">
                {roleOrder.map((r) => {
                  const cur = p.members.find((m) => m.role === r)?.freelancerId ?? "";
                  return (
                    <div key={r} className="flex items-center justify-between gap-3">
                      <span className="w-40 shrink-0 text-sm text-muted">{roleLabel[r]}</span>
                      <Select aria-label={`${p.name} ${roleLabel[r]}`} value={cur} className="h-9 text-sm" onChange={(e) => e.target.value && act(() => repo.setPodMember(p.id, r, e.target.value), "Member updated")}>
                        {!cur && <option value="">Choose…</option>}
                        {active.filter((f) => f.role === r).map((f) => <option key={f.id} value={f.id}>{f.name}{f.availability === "full" ? " (full)" : ""}</option>)}
                      </Select>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between gap-3">
                  <span className="w-40 shrink-0 text-sm text-muted">Maker</span>
                  <Select aria-label={`${p.name} maker`} value={p.makerId ?? ""} className="h-9 text-sm" onChange={(e) => e.target.value && act(() => repo.assignPodToMaker(p.id, e.target.value), "Pod reassigned")}>
                    {!p.makerId && <option value="">Choose a maker…</option>}
                    {data.makers.filter((m) => m.verificationStatus === "approved").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </Select>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-4 gap-3 border-t border-line pt-4 text-sm">
                <div><p className="text-xs text-muted">Active tasks</p><p className="font-display text-xl text-forest">{s.active}</p></div>
                <div><p className="text-xs text-muted">This week</p><p className="font-display text-xl text-forest">{s.weeklyActivity}</p></div>
                <div><p className="text-xs text-muted">Overdue</p><p className={s.overdue ? "font-display text-xl text-terracotta" : "font-display text-xl text-forest"}>{s.overdue}</p></div>
                <div><p className="text-xs text-muted">Performance</p><p className="font-display text-xl text-forest">{p.performance || "New"}</p></div>
              </div>
              <div className="mt-3"><div className="flex justify-between text-xs text-muted"><span>Task completion</span><span>{s.completion}%</span></div><ProgressBar value={s.completion} className="mt-1" /></div>
            </Panel>
          );
        })}
      </div>
      {creating && <CreatePod onClose={() => setCreating(false)} freelancers={active} makers={unpodded} pods={data.pods} />}
    </div>
  );
}

function CreatePod({ onClose, freelancers, makers, pods }: { onClose: () => void; freelancers: FreelancerProfile[]; makers: MakerWithPrivate[]; pods: Pod[] }) {
  const { repo } = useApp();
  const suggestion = matchPod(freelancers, pods);
  const [name, setName] = useState("");
  const [makerId, setMakerId] = useState("");
  const [members, setMembers] = useState<Partial<Record<FreelancerRole, string>>>({});
  const [busy, setBusy] = useState(false);
  async function save() {
    if (name.trim().length < 3) return toast.error("Name the pod, e.g. Pod Bandhani");
    setBusy(true);
    try {
      await repo.createPod(name.trim(), members, makerId || null);
      toast.success(`${name} created`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't create the pod");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onClose={onClose} title="Create a pod">
      <div className="space-y-4 px-6 py-5">
        <Field label="Pod name" htmlFor="pn"><Input id="pn" value={name} onChange={(e) => setName(e.target.value)} placeholder="Pod Bandhani" /></Field>
        {roleOrder.map((r) => (
          <Field key={r} label={roleLabel[r]} htmlFor={`cm-${r}`} hint={suggestion.picks[r] ? `Suggested: ${suggestion.picks[r]!.name}` : "No one available in this role"}>
            <Select id={`cm-${r}`} value={members[r] ?? ""} onChange={(e) => setMembers({ ...members, [r]: e.target.value || undefined })}>
              <option value="">Leave empty for now</option>
              {freelancers.filter((f) => f.role === r).map((f) => <option key={f.id} value={f.id}>{f.name}{f.availability === "full" ? " (full)" : ""}</option>)}
            </Select>
          </Field>
        ))}
        <Button variant="link" size="sm" onClick={() => setMembers(Object.fromEntries(roleOrder.filter((r) => suggestion.picks[r]).map((r) => [r, suggestion.picks[r]!.id])))}>
          <Wand2 className="h-4 w-4" /> Use suggested members
        </Button>
        <Field label="Assign to maker (optional)" htmlFor="pm">
          <Select id="pm" value={makerId} onChange={(e) => setMakerId(e.target.value)}>
            <option value="">Not yet</option>
            {makers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
        </Field>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={busy}>Create pod</Button>
        </div>
      </div>
    </Dialog>
  );
}
