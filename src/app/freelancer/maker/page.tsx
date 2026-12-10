"use client";

import Link from "next/link";
import { ExternalLink, MapPin, Store } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { ActiveOnly, type PodWorkspace } from "@/components/workspace/freelancer-context";
import { productStatusLabel, productStatusTone } from "@/lib/workspace/labels";
import { inr } from "@/lib/utils";
import { Avatar, Badge, EmptyState, Skeleton, VerifiedBadge } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/workspace/ui";
import { StarterKitTracker } from "@/components/workspace/starter-kit";

export default function AssignedMakerPage() {
  return <ActiveOnly>{(_me, ws) => <AssignedMakers ws={ws} />}</ActiveOnly>;
}

function AssignedMakers({ ws }: { ws: PodWorkspace }) {
  const makerIds = ws.pods.map((p) => p.makerId).filter(Boolean) as string[];
  const { data } = useData(async (r) => {
    const [kits, products] = await Promise.all([Promise.all(makerIds.map((id) => r.getStarterKit(id))), r.listProducts({ makers: makerIds })]);
    return { kits, products };
  }, [makerIds.join(",")]);
  if (makerIds.length === 0) {
    return (
      <div>
        <PageHeader eyebrow="Assigned maker" title="Your maker" />
        <EmptyState icon={<Store className="h-8 w-8" />} title="No maker yet" description="Your pod will be assigned to a verified maker soon." />
      </div>
    );
  }
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  return (
    <div className="space-y-10">
      {makerIds.map((id, i) => {
        const m = ws.makers.find((x) => x.id === id);
        const kit = data.kits[i];
        const products = data.products.filter((p) => p.makerId === id);
        if (!m) return null;
        return (
          <div key={id}>
            <PageHeader
              eyebrow={`Assigned maker · ${ws.pods.find((p) => p.makerId === id)?.name}`}
              title={m.name}
              description={m.shortStory}
              action={<ButtonLink href={`/makers/${m.slug}`} variant="outline" size="sm"><ExternalLink className="h-4 w-4" /> Public page</ButtonLink>}
            />
            <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
              <Panel title="Profile">
                <div className="flex items-center gap-4">
                  <Avatar initials={m.initials} tone={m.portraitTone} size={56} />
                  <div>
                    <p className="font-medium">{m.businessName}</p>
                    <p className="flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" /> {m.city}, {m.state}</p>
                    <VerifiedBadge className="mt-1" />
                  </div>
                </div>
                <dl className="mt-5 space-y-3 text-sm">
                  <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Craft</dt><dd>{m.craft} · {m.yearsOfExperience} years</dd></div>
                  <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Materials</dt><dd>{m.materials.join(", ")}</dd></div>
                  <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Process</dt><dd><ol className="list-decimal pl-5">{m.process.map((p) => <li key={p}>{p}</li>)}</ol></dd></div>
                </dl>
              </Panel>
              <Panel title="Starter kit" description="Tick steps off as your pod completes them. Finishing 'Store published' opens the shop.">
                {kit ? <StarterKitTracker kit={kit} editable /> : <p className="text-sm text-muted">No starter kit yet.</p>}
              </Panel>
            </div>
            <Panel title={`Live products (${products.length})`} className="mt-6">
              {products.length === 0 ? (
                <p className="text-sm text-muted">No live products yet.</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((p) => (
                    <li key={p.id} className="flex min-w-0 items-center justify-between gap-3 rounded-[6px] border border-line px-3 py-2.5 text-sm">
                      <Link href={`/products/${p.slug}`} className="min-w-0 truncate hover:text-forest">{p.name}</Link>
                      <span className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-xs">
                        {inr(p.price)} · {p.stock} left
                        <Badge tone={productStatusTone[p.status]}>{productStatusLabel[p.status]}</Badge>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        );
      })}
    </div>
  );
}
