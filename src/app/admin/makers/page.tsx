"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import type { VerificationStatus } from "@/lib/types";
import { useData } from "@/lib/hooks/use-data";
import { verificationLabel, verificationTone } from "@/lib/workspace/labels";
import { formatDate } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Input } from "@/components/ui/form";
import { PageHeader, Panel, PersonChip, Table, Tabs, Td, Th } from "@/components/workspace/ui";

type Tab = "queue" | "approved" | "attention" | "drafts" | "all";
const groups: Record<Tab, VerificationStatus[] | null> = {
  queue: ["submitted", "under_review"],
  approved: ["approved"],
  attention: ["resubmission_required", "rejected"],
  drafts: ["draft"],
  all: null,
};

export default function AdminMakersPage() {
  const { data } = useData(async (r) => {
    const [makers, pods, categories] = await Promise.all([r.listAllMakers(), r.listPods(), r.listCategories()]);
    return { makers, pods, categories };
  });
  const [tab, setTab] = useState<Tab>("queue");
  const [q, setQ] = useState("");
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const count = (t: Tab) => data.makers.filter((m) => !groups[t] || groups[t]!.includes(m.verificationStatus)).length;
  const shown = data.makers
    .filter((m) => !groups[tab] || groups[tab]!.includes(m.verificationStatus))
    .filter((m) => !q || `${m.name} ${m.businessName} ${m.craft} ${m.city}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.submittedAt ?? b.joinedAt).localeCompare(a.submittedAt ?? a.joinedAt));
  return (
    <div>
      <PageHeader eyebrow="Makers" title="Maker verification" description="Review applications, check private documents, and approve makers. Only approved makers get the Verified Maker badge and can publish products." />
      <Panel bodyClassName="pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={tab} onChange={setTab} options={[
            { value: "queue", label: "Review queue", count: count("queue") },
            { value: "attention", label: "Needs maker action", count: count("attention") },
            { value: "approved", label: "Verified", count: count("approved") },
            { value: "drafts", label: "Drafts", count: count("drafts") },
            { value: "all", label: "All", count: count("all") },
          ]} />
          <div className="relative mb-5 w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input aria-label="Search makers" placeholder="Search makers" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 pl-9 text-sm" />
          </div>
        </div>
        <Table>
          <thead><tr><Th>Maker</Th><Th>Craft</Th><Th>Location</Th><Th>Submitted</Th><Th>Pod</Th><Th>Status</Th></tr></thead>
          <tbody>
            {shown.map((m) => (
              <tr key={m.id} className="hover:bg-ivory-200/40">
                <Td><Link href={`/admin/makers/${m.id}`} className="hover:text-forest"><PersonChip initials={m.initials} tone={m.portraitTone} name={m.name} sub={m.businessName} /></Link></Td>
                <Td>{m.craft}<span className="block text-xs text-muted">{data.categories.find((c) => c.id === m.categoryId)?.name}</span></Td>
                <Td>{m.city}, {m.state}</Td>
                <Td>{m.submittedAt ? formatDate(m.submittedAt) : <span className="text-muted">Not yet</span>}</Td>
                <Td>{data.pods.find((p) => p.makerId === m.id)?.name ?? <span className="text-muted">None</span>}</Td>
                <Td><Badge tone={verificationTone[m.verificationStatus]}>{verificationLabel[m.verificationStatus]}</Badge></Td>
              </tr>
            ))}
            {shown.length === 0 && <tr><Td colSpan={6} className="py-10 text-center text-muted">Nothing here.</Td></tr>}
          </tbody>
        </Table>
      </Panel>
    </div>
  );
}
