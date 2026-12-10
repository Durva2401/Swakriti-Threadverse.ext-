"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { FreelancerProfile, FreelancerRole, Pod } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { availabilityLabel, freelancerStatusLabel, roleLabel, roleOrder } from "@/lib/workspace/labels";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/form";
import { PageHeader, Panel, PersonChip, StatCard, StatGrid, Table, Tabs, Td, Th } from "@/components/workspace/ui";

const statusTone = { applied: "gold", onboarding: "sage", active: "forest", inactive: "muted" } as const;

export default function AdminFreelancersPage() {
  const { repo } = useApp();
  const { data } = useData(async (r) => {
    const [freelancers, pods, makers] = await Promise.all([r.listFreelancers(), r.listPods(), r.listAllMakers()]);
    return { freelancers, pods, makers };
  });
  const [role, setRole] = useState<"all" | FreelancerRole>("all");
  const [status, setStatus] = useState("all");
  const [assign, setAssign] = useState<FreelancerProfile | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const podsOf = (id: string) => data.pods.filter((p) => p.members.some((m) => m.freelancerId === id));
  const shown = data.freelancers.filter((f) => (role === "all" || f.role === role) && (status === "all" || f.status === status));

  async function review(f: FreelancerProfile, decision: "approve" | "reject") {
    setBusy(f.id);
    try {
      await repo.reviewFreelancer(f.id, decision);
      toast.success(decision === "approve" ? `${f.name} approved` : `${f.name} marked inactive`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Freelancers" title="Student talent network" description="Approve applications, check skills and availability, and place freelancers in pods." />
      <StatGrid className="mb-6">
        {roleOrder.map((r) => (
          <StatCard key={r} label={roleLabel[r]} value={data.freelancers.filter((f) => f.role === r && f.status === "active").length} hint={`${data.freelancers.filter((f) => f.role === r && f.availability !== "full" && f.status === "active").length} with capacity`} />
        ))}
        <StatCard label="Applications" value={data.freelancers.filter((f) => f.status === "applied").length} hint={`${data.freelancers.filter((f) => f.status === "onboarding").length} onboarding`} tone="forest" />
      </StatGrid>
      <Panel bodyClassName="pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={role} onChange={setRole} options={[{ value: "all", label: "All roles", count: data.freelancers.length }, ...roleOrder.map((r) => ({ value: r, label: roleLabel[r], count: data.freelancers.filter((f) => f.role === r).length }))]} />
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="mb-5 h-9 w-auto text-sm">
            <option value="all">Any status</option>
            {Object.entries(freelancerStatusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <Table>
          <thead><tr><Th>Freelancer</Th><Th>Role</Th><Th>Skills</Th><Th>Availability</Th><Th>Pods</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {shown.map((f) => (
              <tr key={f.id}>
                <Td><PersonChip initials={f.initials} name={f.name} sub={f.college} /></Td>
                <Td>{roleLabel[f.role]}</Td>
                <Td className="max-w-[220px]"><span className="line-clamp-2 text-xs text-muted">{f.skills.join(", ")}</span></Td>
                <Td>{availabilityLabel[f.availability]}</Td>
                <Td className="text-xs">{podsOf(f.id).map((p) => p.name).join(", ") || <span className="text-muted">None</span>}</Td>
                <Td><Badge tone={statusTone[f.status]}>{freelancerStatusLabel[f.status]}</Badge></Td>
                <Td className="text-right">
                  <div className="flex justify-end gap-1.5">
                    {f.status === "applied" && <>
                      <Button size="sm" onClick={() => review(f, "approve")} loading={busy === f.id}>Approve</Button>
                      <Button size="sm" variant="ghost" onClick={() => review(f, "reject")}>Decline</Button>
                    </>}
                    {f.status === "inactive" && <Button size="sm" variant="outline" onClick={() => review(f, "approve")}>Reactivate</Button>}
                    {f.status === "active" && <Button size="sm" variant="outline" onClick={() => setAssign(f)}>Assign to pod</Button>}
                  </div>
                </Td>
              </tr>
            ))}
            {shown.length === 0 && <tr><Td colSpan={7} className="py-10 text-center text-muted">No freelancers match.</Td></tr>}
          </tbody>
        </Table>
      </Panel>
      {assign && <AssignDialog f={assign} pods={data.pods} makers={data.makers} freelancers={data.freelancers} onClose={() => setAssign(null)} />}
    </div>
  );
}

function AssignDialog({ f, pods, makers, freelancers, onClose }: { f: FreelancerProfile; pods: Pod[]; makers: { id: string; name: string }[]; freelancers: FreelancerProfile[]; onClose: () => void }) {
  const { repo } = useApp();
  const [podId, setPodId] = useState(pods.find((p) => !p.members.some((m) => m.role === f.role))?.id ?? pods[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const pod = pods.find((p) => p.id === podId);
  const current = freelancers.find((x) => x.id === pod?.members.find((m) => m.role === f.role)?.freelancerId);
  async function save() {
    setBusy(true);
    try {
      await repo.setPodMember(podId, f.role, f.id);
      toast.success(`${f.name} joined ${pod?.name}`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't assign");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onClose={onClose} title={`Assign ${f.name}`} description={`${roleLabel[f.role]} role`}>
      <div className="space-y-4 px-6 py-5">
        <Field label="Pod" htmlFor="pod">
          <Select id="pod" value={podId} onChange={(e) => setPodId(e.target.value)}>
            {pods.map((p) => {
              const filled = p.members.some((m) => m.role === f.role);
              return <option key={p.id} value={p.id}>{p.name} · {makers.find((m) => m.id === p.makerId)?.name ?? "No maker"}{filled ? "" : " · role open"}</option>;
            })}
          </Select>
        </Field>
        {current && current.id !== f.id && <p className="text-sm text-terracotta">This replaces {current.name} as {roleLabel[f.role]} in {pod?.name}.</p>}
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={busy} disabled={!podId || current?.id === f.id}>Assign</Button>
        </div>
      </div>
    </Dialog>
  );
}
