import { businessRules } from "@/lib/config/business";

export interface SplitRule {
  makerPct: number;
  podPct: number;
  platformPct: number;
}

export interface SplitResult extends SplitRule {
  grossAmount: number;
  makerShare: number;
  podShare: number;
  platformShare: number;
}

/**
 * Fair split-payout engine.
 * Rounds maker and pod shares to the nearest rupee and gives the platform the
 * remainder, so the three shares always add up exactly to the gross amount.
 */
export function calculateSplit(grossAmount: number, rule: SplitRule = businessRules.revenueSplit): SplitResult {
  if (Math.abs(rule.makerPct + rule.podPct + rule.platformPct - 100) > 0.001) {
    throw new Error("Revenue split percentages must add up to 100");
  }
  const gross = Math.max(0, Math.round(grossAmount));
  const makerShare = Math.round((gross * rule.makerPct) / 100);
  const podShare = Math.round((gross * rule.podPct) / 100);
  const platformShare = gross - makerShare - podShare;
  return { ...rule, grossAmount: gross, makerShare, podShare, platformShare };
}

export interface SplitLine {
  makerId: string;
  lineTotal: number;
}

/**
 * Splits a multi-maker order. The coupon discount is allocated across lines in
 * proportion to their value, then each maker's eligible amount is split.
 */
export function splitOrderByMaker(lines: SplitLine[], discount: number, rule: SplitRule = businessRules.revenueSplit) {
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const byMaker = new Map<string, number>();
  for (const l of lines) byMaker.set(l.makerId, (byMaker.get(l.makerId) ?? 0) + l.lineTotal);

  const entries = [...byMaker.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)); // same order as place_order()
  let allocated = 0;
  return entries.map(([makerId, gross], idx) => {
    const share = subtotal > 0 ? (gross / subtotal) * discount : 0;
    const makerDiscount = idx === entries.length - 1 ? discount - allocated : Math.round(share);
    allocated += makerDiscount;
    return { makerId, ...calculateSplit(gross - makerDiscount, rule) };
  });
}
