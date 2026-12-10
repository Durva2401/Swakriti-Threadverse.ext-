"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, IndianRupee, Package, ShieldCheck, ShoppingBag, Sparkles, Wallet } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { useMakerCtx } from "@/components/workspace/maker-context";
import { makerEarnings, podStats, weeklySeries } from "@/lib/services/workspace";
import { statusLabel, statusTone } from "@/lib/order-status";
import { verificationLabel, verificationTone } from "@/lib/workspace/labels";
import { formatDate, inr } from "@/lib/utils";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Panel, ProgressBar, StatCard, StatGrid } from "@/components/workspace/ui";
import { AreaTrend } from "@/components/workspace/charts";
import { StarterKitTracker, kitProgress } from "@/components/workspace/starter-kit";

export default function MakerOverview() {
  const { maker, loading } = useMakerCtx();
  if (loading) return <Skeleton className="h-[520px] w-full" />;
  if (!maker) {
    return (
      <div>
        <PageHeader eyebrow="Welcome to Swakriti" title="Your craft deserves more than a follower count" />
        <EmptyState
          icon={<ShieldCheck className="h-8 w-8" />}
          title="Start your maker application"
          description="Five short steps: you, your business, your craft story, verification documents, and submit. Once approved you get the Verified Maker badge, an eight-step starter kit and a dedicated three-person pod."
          action={<ButtonLink href="/maker/onboarding">Start application</ButtonLink>}
        />
      </div>
    );
  }
  if (maker.verificationStatus !== "approved") {
    const needsAction = ["draft", "resubmission_required", "rejected"].includes(maker.verificationStatus);
    return (
      <div>
        <PageHeader eyebrow="Maker studio" title={`Namaste, ${maker.name.split(" ")[0]}`} />
        <Panel>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-display text-2xl text-forest">Verification</p>
            <Badge tone={verificationTone[maker.verificationStatus]}>{verificationLabel[maker.verificationStatus]}</Badge>
          </div>
          <p className="mt-2 max-w-xl text-sm text-muted">
            {maker.verificationStatus === "draft" && "Your application is saved as a draft. Finish the remaining steps and submit it for review."}
            {maker.verificationStatus === "submitted" && "Thanks for applying. Our team will start reviewing your application shortly."}
            {maker.verificationStatus === "under_review" && "We're reviewing your documents. We may call you for a short video visit of your workshop."}
            {maker.verificationStatus === "resubmission_required" && (maker.reviewerNotes || "We need a little more information. Please update your application.")}
            {maker.verificationStatus === "rejected" && (maker.reviewerNotes || "We couldn't approve this application. You can update it and apply again.")}
          </p>
          <div className="mt-5">
            <ButtonLink href="/maker/onboarding" variant={needsAction ? "primary" : "outline"}>
              {needsAction ? "Continue application" : "View application"}
            </ButtonLink>
          </div>
        </Panel>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            ["Verified Maker badge", "Shown on your profile and every product, so buyers trust what they see."],
            ["A dedicated pod", "Three trained student managers for your store, content and pricing."],
            ["Fair, transparent split", "You keep 65% of every eligible sale. Every rupee is shown in your ledger."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-[6px] border border-line bg-white p-5">
              <Sparkles className="h-5 w-5 text-gold" />
              <p className="mt-3 font-display text-lg text-forest">{t}</p>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return <Dashboard makerId={maker.id} name={maker.name} />;
}

function Dashboard({ makerId, name }: { makerId: string; name: string }) {
  const { data } = useData(
    async (r) => {
      const [products, ledger, orders, kit, pods, tasks] = await Promise.all([
        r.listMakerProducts(makerId),
        r.listLedger({ makerId }),
        r.listMakerOrders(makerId),
        r.getStarterKit(makerId),
        r.listPods({ makerId }),
        r.listTasks({ makerId }),
      ]);
      return { products, ledger, orders, kit, pod: pods[0] ?? null, tasks };
    },
    [makerId],
  );
  if (!data) return <Skeleton className="h-[520px] w-full" />;
  const e = makerEarnings(data.ledger);
  const pod = data.pod ? podStats(data.pod, data.tasks) : null;
  const live = data.products.filter((p) => p.status === "published" || p.status === "out_of_stock").length;
  const series = weeklySeries(
    data.ledger.filter((r) => r.orderStatus !== "cancelled"),
    (r) => r.createdAt,
    (r) => r.grossAmount,
  );
  const mineOf = (o: (typeof data.orders)[number]) => o.items.filter((i) => i.makerId === makerId);

  return (
    <div>
      <PageHeader
        eyebrow="Maker studio"
        title={`Namaste, ${name.split(" ")[0]}`}
        description="Sales, payouts, your store launch and your pod's work, all in one place."
        action={<ButtonLink href="/maker/products/new" size="sm">Add a product</ButtonLink>}
      />
      <StatGrid>
        <StatCard label="Total sales" value={inr(e.gross)} hint="Eligible item value, after discounts" icon={<IndianRupee className="h-5 w-5" />} tone="forest" />
        <StatCard label="Orders" value={e.orders} hint={`${data.orders.filter((o) => ["placed", "confirmed", "processing"].includes(o.status)).length} to fulfil`} icon={<ShoppingBag className="h-5 w-5" />} />
        <StatCard label="Products listed" value={live} hint={`${data.products.filter((p) => p.status === "pending_review").length} pending review`} icon={<Package className="h-5 w-5" />} />
        <StatCard label="Available balance" value={inr(e.ready)} hint={`${inr(e.pending)} pending on orders in transit`} icon={<Wallet className="h-5 w-5" />} />
      </StatGrid>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Sales, last 8 weeks" description="Gross eligible value per week">
          <AreaTrend data={series} />
        </Panel>
        <div className="grid gap-6">
          <Panel title="Store launch" action={<Link href="/maker/shop" className="text-sm text-forest hover:underline">My shop</Link>}>
            {data.kit ? <StarterKitTracker kit={data.kit} compact /> : <p className="text-sm text-muted">Your starter kit appears once you&apos;re verified.</p>}
            {data.kit && kitProgress(data.kit) < 100 && (
              <p className="mt-3 text-xs text-muted">Next: {data.kit.items.find((i) => !i.completed)?.label}. Your pod ticks these off as they finish.</p>
            )}
          </Panel>
          <Panel title="Pod task completion" action={<Link href="/maker/tasks" className="text-sm text-forest hover:underline">Tasks</Link>}>
            {pod && data.pod ? (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted">{data.pod.name} · {pod.active} active</p>
                  <span className="font-display text-2xl text-forest">{pod.completion}%</span>
                </div>
                <ProgressBar value={pod.completion} className="mt-2" />
              </>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted">
                <ClipboardList className="h-4 w-4" /> Your pod is being formed. We&apos;ll notify you when your team is ready.
              </p>
            )}
          </Panel>
        </div>
      </div>

      <Panel title="Recent orders" className="mt-6" action={<Link href="/maker/orders" className="inline-flex items-center gap-1 text-sm text-forest hover:underline">All orders <ArrowRight className="h-3.5 w-3.5" /></Link>}>
        {data.orders.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">No orders yet. Once your products are live, orders appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.orders.slice(0, 5).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="truncate text-xs text-muted">
                    {mineOf(o).map((i) => `${i.productName} × ${i.quantity}`).join(", ")} · {formatDate(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums">{inr(mineOf(o).reduce((s, i) => s + i.lineTotal, 0))}</span>
                  <Badge tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
