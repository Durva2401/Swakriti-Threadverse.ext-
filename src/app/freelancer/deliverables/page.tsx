"use client";

import { FolderOpen } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import { ActiveOnly } from "@/components/workspace/freelancer-context";
import { taskStatusLabel } from "@/lib/workspace/labels";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState } from "@/components/ui/misc";
import { PageHeader, Panel, Table, Td, Th } from "@/components/workspace/ui";

export default function DeliverablesPage() {
  const { repo } = useApp();
  async function open(d: { url?: string | null; storagePath?: string | null }) {
    if (d.url) return window.open(d.url, "_blank", "noopener");
    if (d.storagePath) {
      const url = await repo.getPrivateFileUrl("deliverable", d.storagePath).catch(() => null);
      if (url) return window.open(url, "_blank", "noopener");
    }
    toast("In demo mode only the file name is kept.");
  }
  return (
    <ActiveOnly>
      {(me, ws) => {
        const rows = ws.tasks.flatMap((t) => t.deliverables.map((d) => ({ d, t })));
        return (
          <div>
            <PageHeader eyebrow="Deliverables" title="Work delivered" description="Everything your pod has delivered. Add new deliverables from a task on the task board." />
            {rows.length === 0 ? (
              <EmptyState icon={<FolderOpen className="h-8 w-8" />} title="No deliverables yet" description="Open a task and upload a file or paste a link to share your work." />
            ) : (
              <Panel>
                <Table>
                  <thead><tr><Th>Deliverable</Th><Th>Task</Th><Th>By</Th><Th>Added</Th></tr></thead>
                  <tbody>
                    {rows.sort((a, b) => b.d.addedAt.localeCompare(a.d.addedAt)).map(({ d, t }) => (
                      <tr key={d.id}>
                        <Td><button onClick={() => open(d)} className="font-medium text-forest hover:underline">{d.name}</button></Td>
                        <Td>{t.title}<span className="ml-2"><Badge tone="muted">{taskStatusLabel[t.status]}</Badge></span></Td>
                        <Td className={d.addedBy === me.name ? "font-medium" : ""}>{d.addedBy}</Td>
                        <Td>{formatDate(d.addedAt)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Panel>
            )}
          </div>
        );
      }}
    </ActiveOnly>
  );
}
