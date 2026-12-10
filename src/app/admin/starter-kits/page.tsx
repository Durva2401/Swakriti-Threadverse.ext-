"use client";

import { useState } from "react";
import { useData } from "@/lib/hooks/use-data";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { PageHeader, Panel, PersonChip, ProgressBar, StatCard, StatGrid, Table, Td, Th } from "@/components/workspace/ui";
import { StarterKitTracker, kitProgress } from "@/components/workspace/starter-kit";

export default function AdminStarterKitsPage() {
  const { data } = useData(async (r) => {
    const [kits, makers, pods] = await Promise.all([r.listStarterKits(), r.listAllMakers(), r.listPods()]);
    return { kits, makers, pods };
  });
  const [open, setOpen] = useState<string | null>(null);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const kits = [...data.kits].sort((a, b) => kitProgress(a) - kitProgress(b));
  const current = data.kits.find((k) => k.id === open);
  return (
    <div>
      <PageHeader eyebrow="Starter kits" title="Store launches" description="Every approved maker gets an eight-step starter kit. Pods tick steps off; the store goes live at step 8." />
      <StatGrid className="mb-6">
        <StatCard label="Kits issued" value={data.kits.length} />
        <StatCard label="Stores launched" value={data.kits.filter((k) => k.status === "completed").length} tone="forest" />
        <StatCard label="In progress" value={data.kits.filter((k) => k.status !== "completed").length} />
        <StatCard label="Average progress" value={`${Math.round(data.kits.reduce((s, k) => s + kitProgress(k), 0) / Math.max(1, data.kits.length))}%`} />
      </StatGrid>
      <Panel>
        <Table>
          <thead><tr><Th>Maker</Th><Th>Pod</Th><Th className="w-[34%]">Progress</Th><Th>Next step</Th><Th>Status</Th></tr></thead>
          <tbody>
            {kits.map((k) => {
              const m = data.makers.find((x) => x.id === k.makerId);
              const pct = kitProgress(k);
              return (
                <tr key={k.id} className="cursor-pointer hover:bg-ivory-200/40" onClick={() => setOpen(k.id)}>
                  <Td>{m && <PersonChip initials={m.initials} tone={m.portraitTone} name={m.name} sub={m.businessName} />}</Td>
                  <Td>{data.pods.find((p) => p.makerId === k.makerId)?.name ?? <span className="text-muted">None</span>}</Td>
                  <Td><div className="flex items-center gap-3"><ProgressBar value={pct} tone={pct === 100 ? "forest" : "gold"} /><span className="w-10 text-right text-xs tabular-nums">{pct}%</span></div></Td>
                  <Td className="text-xs">{k.items.find((i) => !i.completed)?.label ?? "Launched"}</Td>
                  <Td><Badge tone={k.status === "completed" ? "forest" : "gold"}>{k.status === "completed" ? "Launched" : "In progress"}</Badge></Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Panel>
      <Dialog open={!!current} onClose={() => setOpen(null)} title={data.makers.find((m) => m.id === current?.makerId)?.name ?? "Starter kit"} className="max-w-2xl">
        {current && <div className="px-6 py-5"><StarterKitTracker kit={current} editable /></div>}
      </Dialog>
    </div>
  );
}
