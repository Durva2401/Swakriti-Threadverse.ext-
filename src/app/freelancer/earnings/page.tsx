"use client";

import type { FreelancerProfile } from "@/lib/types";
import { useData } from "@/lib/hooks/use-data";
import { ActiveOnly, type PodWorkspace } from "@/components/workspace/freelancer-context";
import { businessRules } from "@/lib/config/business";
import { freelancerEarnings, memberShare } from "@/lib/services/workspace";
import { payoutLabel, payoutTone } from "@/lib/workspace/labels";
import { formatDate, inr } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Money, PageHeader, Panel, SimulatedNote, StatCard, StatGrid, Table, Td, Th } from "@/components/workspace/ui";
import { LedgerTable } from "@/components/workspace/ledger-table";

export default function FreelancerEarningsPage() {
  return <ActiveOnly>{(me, ws) => <Earnings me={me} ws={ws} />}</ActiveOnly>;
}

function Earnings({ me, ws }: { me: FreelancerProfile; ws: PodWorkspace }) {
  const podIds = ws.pods.map((p) => p.id);
  const { data } = useData(async (r) => {
    const [ledger, payouts] = await Promise.all([r.listLedger({ podIds }), r.listPayouts({ podIds })]);
    return { ledger, payouts };
  }, [podIds.join(",")]);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const e = freelancerEarnings(data.ledger, ws.pods, me.id);
  const completed = ws.tasks.filter((t) => t.assigneeId === me.id && t.status === "completed").length;
  const roleIn = (podId: string) => ws.pods.find((p) => p.id === podId)?.members.find((m) => m.freelancerId === me.id)?.role;
  return (
    <div>
      <PageHeader eyebrow="Earnings" title="Your earnings" description={`Your pod receives ${businessRules.revenueSplit.podPct}% of every eligible sale from its maker. ${businessRules.podShareNote}`} />
      <StatGrid>
        <StatCard label="Total earned" value={inr(e.total)} hint="Your share across all orders" tone="forest" />
        <StatCard label="Paid out" value={inr(e.paid)} hint="Simulated payouts" />
        <StatCard label="Pending" value={inr(e.pending)} hint="Paid after delivery" />
        <StatCard label="Completed tasks" value={completed} hint="In your current pods" />
      </StatGrid>
      <Panel title="Order-by-order" className="mt-6">
        <LedgerTable rows={e.rows} makers={ws.makers} extra={{ label: "Your share", cell: (r) => inr(e.rows.find((x) => x.id === r.id)?.myShare ?? 0) }} />
      </Panel>
      <Panel title="Pod payout history" className="mt-6">
        {data.payouts.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">No payouts yet.</p>
        ) : (
          <Table>
            <thead><tr><Th>Reference</Th><Th>Pod</Th><Th>Date</Th><Th className="text-right">Pod payout</Th><Th className="text-right">Your share</Th><Th>Status</Th></tr></thead>
            <tbody>
              {data.payouts.map((p) => {
                const role = roleIn(p.recipientId);
                return (
                  <tr key={p.id}>
                    <Td className="font-mono text-xs">{p.reference}</Td>
                    <Td>{ws.pods.find((x) => x.id === p.recipientId)?.name}</Td>
                    <Td>{formatDate(p.paidAt ?? p.createdAt)}</Td>
                    <Td className="text-right"><Money value={p.amount} /></Td>
                    <Td className="text-right font-medium">{role ? inr(memberShare(p.amount, role)) : "–"}</Td>
                    <Td><Badge tone={payoutTone[p.status]}>{payoutLabel[p.status]}</Badge></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>
      <div className="mt-6"><SimulatedNote>Earnings and payouts in this prototype are simulated. No real money is transferred.</SimulatedNote></div>
    </div>
  );
}
