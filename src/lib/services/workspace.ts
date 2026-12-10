/**
 * Pure business logic for the maker / freelancer / admin workspaces. Used by the
 * demo backend directly and mirrored by the SQL functions in 0004_workspaces.sql.
 */
import type { FreelancerProfile, FreelancerRole, LedgerRow, Pod, Task } from "@/lib/types";
import { roleOrder } from "@/lib/workspace/labels";

// ---------------------------------------------------------------------------
// Pod matching: for each role pick an active freelancer who is not fully
// booked, preferring fewer current pods, then "available" over "limited",
// then higher rating. Returns the roles nobody could fill.
// ---------------------------------------------------------------------------
export function matchPod(freelancers: FreelancerProfile[], pods: Pod[]) {
  const load = (id: string) => pods.filter((p) => p.status !== "paused" && p.members.some((m) => m.freelancerId === id)).length;
  const picks: Partial<Record<FreelancerRole, FreelancerProfile>> = {};
  const missing: FreelancerRole[] = [];
  for (const role of roleOrder) {
    const best = freelancers
      .filter((f) => f.role === role && f.status === "active" && f.availability !== "full")
      .sort(
        (a, b) =>
          load(a.id) - load(b.id) ||
          Number(a.availability !== "available") - Number(b.availability !== "available") ||
          b.rating - a.rating ||
          a.id.localeCompare(b.id),
      )[0];
    if (best) picks[role] = best;
    else missing.push(role);
  }
  return { picks, missing };
}

// ---------------------------------------------------------------------------
// Pod stats
// ---------------------------------------------------------------------------
export function podStats(pod: Pod, tasks: Task[], now = new Date()) {
  const mine = tasks.filter((t) => t.podId === pod.id);
  const done = mine.filter((t) => t.status === "completed").length;
  const weekAgo = now.getTime() - 7 * 864e5;
  return {
    total: mine.length,
    active: mine.filter((t) => t.status !== "completed").length,
    completed: done,
    completion: mine.length ? Math.round((done / mine.length) * 100) : 0,
    weeklyActivity: mine.filter((t) => new Date(t.updatedAt).getTime() >= weekAgo).length,
    overdue: mine.filter((t) => t.status !== "completed" && t.dueDate && new Date(`${t.dueDate}T23:59:59`) < now).length,
  };
}

// ---------------------------------------------------------------------------
// Earnings
//   ready    = unpaid share on delivered orders (can be paid out)
//   pending  = unpaid share on orders still on their way
//   paid     = simulated payouts marked paid
// Cancelled orders (split status "failed") are excluded.
// ---------------------------------------------------------------------------
export function makerEarnings(rows: LedgerRow[]) {
  const live = rows.filter((r) => r.payoutStatus !== "failed" && r.orderStatus !== "cancelled");
  const sum = (xs: LedgerRow[], f: (r: LedgerRow) => number) => xs.reduce((s, r) => s + f(r), 0);
  const unpaid = live.filter((r) => r.payoutStatus !== "paid");
  return {
    gross: sum(live, (r) => r.grossAmount),
    maker: sum(live, (r) => r.makerShare),
    pod: sum(live, (r) => r.podShare),
    platform: sum(live, (r) => r.platformShare),
    ready: sum(unpaid.filter((r) => r.orderStatus === "delivered"), (r) => r.makerShare),
    pending: sum(unpaid.filter((r) => r.orderStatus !== "delivered"), (r) => r.makerShare),
    paid: sum(live.filter((r) => r.payoutStatus === "paid"), (r) => r.makerShare),
    orders: new Set(live.map((r) => r.orderId)).size,
  };
}

/** One member's third of a pod share. The last role absorbs rounding, like the order split. */
export function memberShare(podShare: number, role: FreelancerRole) {
  const third = Math.floor(podShare / 3);
  return role === "finance_pricing" ? podShare - third * 2 : third;
}

export function freelancerEarnings(rows: LedgerRow[], pods: Pod[], freelancerId: string) {
  const roleIn = (podId?: string | null) => pods.find((p) => p.id === podId)?.members.find((m) => m.freelancerId === freelancerId)?.role;
  const live = rows.filter((r) => r.payoutStatus !== "failed" && r.orderStatus !== "cancelled" && roleIn(r.podId));
  const share = (r: LedgerRow) => memberShare(r.podShare, roleIn(r.podId)!);
  const sum = (xs: LedgerRow[]) => xs.reduce((s, r) => s + share(r), 0);
  return {
    rows: live.map((r) => ({ ...r, myShare: share(r) })),
    total: sum(live),
    paid: sum(live.filter((r) => r.payoutStatus === "paid")),
    pending: sum(live.filter((r) => r.payoutStatus !== "paid")),
  };
}

/** Group amounts into weekly buckets for charts (last `weeks` weeks, oldest first). */
export function weeklySeries<T>(items: T[], date: (x: T) => string, value: (x: T) => number, weeks = 8, now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay() - (weeks - 1) * 7);
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(start.getTime() + i * 7 * 864e5);
    return { label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), from: d.getTime(), value: 0, count: 0 };
  });
  for (const x of items) {
    const t = new Date(date(x)).getTime();
    const idx = Math.floor((t - start.getTime()) / (7 * 864e5));
    if (idx >= 0 && idx < weeks) {
      buckets[idx].value += value(x);
      buckets[idx].count += 1;
    }
  }
  return buckets;
}

export function isDueSoon(t: Task, days: number, now = new Date()) {
  if (!t.dueDate || t.status === "completed") return false;
  const due = new Date(`${t.dueDate}T23:59:59`).getTime();
  return due - now.getTime() <= days * 864e5;
}
