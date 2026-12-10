import type { AdminData } from "@/lib/hooks/use-admin";
import { businessRules } from "@/lib/config/business";

export function adminMetrics(d: AdminData) {
  const verified = d.makers.filter((m) => m.verificationStatus === "approved");
  const pending = d.makers.filter((m) => ["submitted", "under_review"].includes(m.verificationStatus));
  const activeFl = d.freelancers.filter((f) => f.status === "active");
  const activePods = d.pods.filter((p) => p.status === "active" && p.makerId);
  const live = d.ledger.filter((r) => r.orderStatus !== "cancelled" && r.payoutStatus !== "failed");
  const liveOrders = d.orders.filter((o) => o.status !== "cancelled");
  const launched = d.kits.filter((k) => k.status === "completed").length;
  const published = d.products.filter((p) => p.status === "published" || p.status === "out_of_stock").length;
  const delivered = d.orders.filter((o) => o.status === "delivered").length;
  const { targetMakers, targetFreelancers } = businessRules.pilot;
  const pilotCompletion = Math.round(
    ((Math.min(verified.length, targetMakers) / targetMakers) * 0.4 +
      (Math.min(activeFl.length, targetFreelancers) / targetFreelancers) * 0.3 +
      (Math.min(launched, targetMakers) / targetMakers) * 0.3) *
      100,
  );
  return {
    totalMakers: d.makers.length,
    verified: verified.length,
    pending: pending.length,
    activeFreelancers: activeFl.length,
    activePods: activePods.length,
    totalProducts: d.products.length,
    published,
    pendingProducts: d.products.filter((p) => p.status === "pending_review").length,
    totalOrders: d.orders.length,
    delivered,
    gmv: liveOrders.reduce((s, o) => s + o.total, 0),
    platform: live.reduce((s, r) => s + r.platformShare, 0),
    makerPayouts: live.reduce((s, r) => s + r.makerShare, 0),
    podPayouts: live.reduce((s, r) => s + r.podShare, 0),
    makerPaid: live.filter((r) => r.payoutStatus === "paid").reduce((s, r) => s + r.makerShare, 0),
    launched,
    pilotCompletion,
  };
}
