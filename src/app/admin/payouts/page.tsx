"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { LedgerRow, PayoutStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { businessRules } from "@/lib/config/business";
import { payoutLabel, payoutTone } from "@/lib/workspace/labels";
import { formatDate, inr } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Money, PageHeader, Panel, SimulatedNote, StatCard, StatGrid, Table, Tabs, Td, Th } from "@/components/workspace/ui";
import { LedgerTable } from "@/components/workspace/ledger-table";

export default function AdminPayoutsPage() {
  const { repo } = useApp();
  const { data } = useData(async (r) => {
    const [ledger, payouts, makers, pods] = await Promise.all([r.listLedger(), r.listPayouts(), r.listAllMakers(), r.listPods()]);
    return { ledger, payouts, makers, pods };
  });
  const [tab, setTab] = useState<"ready" | "transit" | "paid" | "all">("ready");
  const [busy, setBusy] = useState(false);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const live = data.ledger.filter((r) => r.orderStatus !== "cancelled" && r.payoutStatus !== "failed");
  const ready = live.filter((r) => r.orderStatus === "delivered" && r.payoutStatus !== "paid");
  const transit = live.filter((r) => r.orderStatus !== "delivered" && r.payoutStatus !== "paid");
  const paid = live.filter((r) => r.payoutStatus === "paid");
  const rows = { ready, transit, paid, all: data.ledger }[tab];
  const sum = (xs: LedgerRow[], f: (r: LedgerRow) => number) => xs.reduce((s, r) => s + f(r), 0);

  async function pay(id: string, status: PayoutStatus) {
    try {
      await repo.simulatePayout(id, status);
      toast.success(`Marked ${payoutLabel[status].toLowerCase()} (simulated)`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the payout");
    }
  }

  async function payAll() {
    setBusy(true);
    try {
      for (const r of ready) await repo.simulatePayout(r.id, "paid");
      toast.success(`${ready.length} payouts marked paid (simulated)`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Some payouts failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Payments & payouts" title="Split-payout ledger" description={`Default split ${businessRules.revenueSplit.makerPct} / ${businessRules.revenueSplit.podPct} / ${businessRules.revenueSplit.platformPct} (maker / pod / platform), applied per maker on every order.`} action={<Button size="sm" onClick={payAll} loading={busy} disabled={!ready.length}>Pay all ready ({ready.length})</Button>} />
      <StatGrid>
        <StatCard label="Ready to pay" value={inr(sum(ready, (r) => r.makerShare + r.podShare))} hint={`${ready.length} delivered orders · makers + pods`} tone="forest" />
        <StatCard label="In transit" value={inr(sum(transit, (r) => r.makerShare + r.podShare))} hint="Payable after delivery" />
        <StatCard label="Paid out" value={inr(sum(paid, (r) => r.makerShare + r.podShare))} hint="Simulated" />
        <StatCard label="Platform revenue" value={inr(sum(live, (r) => r.platformShare))} hint="Eligible value, all orders" />
      </StatGrid>
      <Panel className="mt-6" bodyClassName="pt-2">
        <Tabs value={tab} onChange={setTab} options={[
          { value: "ready", label: "Ready to pay", count: ready.length },
          { value: "transit", label: "In transit", count: transit.length },
          { value: "paid", label: "Paid", count: paid.length },
          { value: "all", label: "All transactions", count: data.ledger.length },
        ]} />
        <LedgerTable
          rows={rows}
          makers={data.makers}
          pods={data.pods}
          actions={(r) =>
            r.payoutStatus === "paid" || r.orderStatus === "cancelled" ? null : (
              <Select aria-label={`Payout for ${r.orderNumber}`} value="" onChange={(e) => e.target.value && pay(r.id, e.target.value as PayoutStatus)} className="h-8 w-32 text-xs">
                <option value="">Simulate…</option>
                <option value="processing">Processing</option>
                <option value="paid">Paid</option>
                <option value="failed">Failed</option>
              </Select>
            )
          }
        />
      </Panel>
      <Panel title="Payout transactions" className="mt-6">
        <Table>
          <thead><tr><Th>Reference</Th><Th>Recipient</Th><Th>Date</Th><Th className="text-right">Amount</Th><Th>Status</Th></tr></thead>
          <tbody>
            {data.payouts.slice(0, 40).map((p) => (
              <tr key={p.id}>
                <Td className="font-mono text-xs">{p.reference}</Td>
                <Td>{p.recipientType === "maker" ? data.makers.find((m) => m.id === p.recipientId)?.name : data.pods.find((x) => x.id === p.recipientId)?.name}<span className="block text-xs capitalize text-muted">{p.recipientType}</span></Td>
                <Td>{formatDate(p.paidAt ?? p.createdAt)}</Td>
                <Td className="text-right"><Money value={p.amount} /></Td>
                <Td><Badge tone={payoutTone[p.status]}>{payoutLabel[p.status]}</Badge></Td>
              </tr>
            ))}
            {data.payouts.length === 0 && <tr><Td colSpan={5} className="py-8 text-center text-muted">No payouts yet.</Td></tr>}
          </tbody>
        </Table>
      </Panel>
      <div className="mt-6"><SimulatedNote>{businessRules.eligibleAmountNote} Payouts here are simulations for the pilot demo. They do not move real money; bank settlement will be configured separately before launch.</SimulatedNote></div>
    </div>
  );
}
