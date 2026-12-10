"use client";

import { Fragment } from "react";
import type { LedgerRow, Maker, Pod } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { statusLabel } from "@/lib/order-status";
import { payoutLabel, payoutTone } from "@/lib/workspace/labels";
import { Badge } from "@/components/ui/misc";
import { Money, Table, Td, Th } from "./ui";

/** The transaction ledger: one row per maker per order. */
export function LedgerTable({
  rows,
  makers,
  pods,
  actions,
  showMaker = true,
  extra,
}: {
  rows: LedgerRow[];
  makers?: Maker[];
  pods?: Pod[];
  actions?: (r: LedgerRow) => React.ReactNode;
  showMaker?: boolean;
  /** extra column (e.g. a freelancer's own share) */
  extra?: { label: string; cell: (r: LedgerRow) => React.ReactNode };
}) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted">No transactions yet.</p>;
  return (
    <Table>
      <thead>
        <tr>
          <Th>Transaction</Th>
          <Th>Order</Th>
          {showMaker && <Th>Maker</Th>}
          {pods && <Th>Pod</Th>}
          <Th className="text-right">Gross</Th>
          <Th className="text-right">Maker</Th>
          <Th className="text-right">Pod</Th>
          <Th className="text-right">Platform</Th>
          {extra && <Th className="text-right">{extra.label}</Th>}
          <Th>Payout</Th>
          {actions && <Th />}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <Fragment key={r.id}>
            <tr>
              <Td>
                <span className="font-mono text-xs">{r.id.slice(0, 14)}</span>
                <span className="block text-xs text-muted">{formatDate(r.createdAt)}</span>
              </Td>
              <Td>
                <span className="font-medium">{r.orderNumber}</span>
                <span className="block text-xs text-muted">{statusLabel[r.orderStatus]}</span>
              </Td>
              {showMaker && <Td>{makers?.find((m) => m.id === r.makerId)?.name ?? r.makerId}</Td>}
              {pods && <Td>{pods.find((p) => p.id === r.podId)?.name ?? <span className="text-muted">None</span>}</Td>}
              <Td className="text-right">
                <Money value={r.grossAmount} />
              </Td>
              <Td className="text-right">
                <Money value={r.makerShare} />
                <span className="block text-xs text-muted">{r.makerPct}%</span>
              </Td>
              <Td className="text-right">
                <Money value={r.podShare} />
                <span className="block text-xs text-muted">{r.podPct}%</span>
              </Td>
              <Td className="text-right">
                <Money value={r.platformShare} />
                <span className="block text-xs text-muted">{r.platformPct}%</span>
              </Td>
              {extra && <Td className="text-right font-medium">{extra.cell(r)}</Td>}
              <Td>
                <Badge tone={payoutTone[r.payoutStatus]}>{payoutLabel[r.payoutStatus]}</Badge>
              </Td>
              {actions && <Td className="text-right">{actions(r)}</Td>}
            </tr>
          </Fragment>
        ))}
      </tbody>
    </Table>
  );
}
