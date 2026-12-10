"use client";

import type { MakerWithPrivate } from "@/lib/types";
import { useData } from "@/lib/hooks/use-data";
import { businessRules } from "@/lib/config/business";
import { makerEarnings } from "@/lib/services/workspace";
import { payoutLabel, payoutTone } from "@/lib/workspace/labels";
import { formatDate, inr } from "@/lib/utils";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Money, PageHeader, Panel, SimulatedNote, StatCard, StatGrid, Table, Td, Th } from "@/components/workspace/ui";
import { LedgerTable } from "@/components/workspace/ledger-table";
import { SplitDonut } from "@/components/workspace/charts";

export default function MakerEarningsPage() {
  return <VerifiedOnly>{(m) => <Earnings maker={m} />}</VerifiedOnly>;
}

function Earnings({ maker }: { maker: MakerWithPrivate }) {
  const { data } = useData(async (r) => {
    const [ledger, payouts] = await Promise.all([r.listLedger({ makerId: maker.id }), r.listPayouts({ makerId: maker.id })]);
    return { ledger, payouts };
  }, [maker.id]);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const e = makerEarnings(data.ledger);
  const { makerPct, podPct, platformPct } = businessRules.revenueSplit;
  return (
    <div>
      <PageHeader eyebrow="Earnings" title="Earnings and payouts" description={`Every eligible sale is split ${makerPct}% to you, ${podPct}% to your pod and ${platformPct}% to Swakriti. Here's every rupee.`} />
      <StatGrid>
        <StatCard label="Gross sales" value={inr(e.gross)} hint="Item value after coupons" tone="forest" />
        <StatCard label="Your share" value={inr(e.maker)} hint={`${makerPct}% of gross`} />
        <StatCard label="Ready for payout" value={inr(e.ready)} hint="From delivered orders" />
        <StatCard label="Paid out" value={inr(e.paid)} hint={`${inr(e.pending)} pending on orders in transit`} />
      </StatGrid>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="Where the money goes">
          <SplitDonut maker={e.maker} pod={e.pod} platform={e.platform} />
          <p className="mt-4 text-xs leading-relaxed text-muted">{businessRules.eligibleAmountNote}</p>
        </Panel>
        <Panel title="Payout history">
          {data.payouts.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">No payouts yet. Payouts are made after delivery.</p>
          ) : (
            <Table>
              <thead><tr><Th>Reference</Th><Th>Date</Th><Th className="text-right">Amount</Th><Th>Status</Th></tr></thead>
              <tbody>
                {data.payouts.map((p) => (
                  <tr key={p.id}>
                    <Td className="font-mono text-xs">{p.reference}</Td>
                    <Td>{formatDate(p.paidAt ?? p.createdAt)}</Td>
                    <Td className="text-right"><Money value={p.amount} /></Td>
                    <Td><Badge tone={payoutTone[p.status]}>{payoutLabel[p.status]}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      </div>
      <Panel title="Transaction breakdown" className="mt-6" description="One row per order. Shipping, GST and gateway fees are not part of the split.">
        <LedgerTable rows={data.ledger} showMaker={false} />
      </Panel>
      <div className="mt-6">
        <SimulatedNote>Payouts in this prototype are simulated by the Swakriti team. No real money is transferred until bank settlement is set up for launch.</SimulatedNote>
      </div>
    </div>
  );
}
