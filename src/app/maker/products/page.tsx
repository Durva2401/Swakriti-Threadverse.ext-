"use client";

import Link from "next/link";
import { useState } from "react";
import { Package, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Product, ProductStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { productStatusLabel, productStatusTone } from "@/lib/workspace/labels";
import { inr } from "@/lib/utils";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { CraftArt } from "@/components/craft-art";
import { PageHeader, Panel, Table, Tabs, Td, Th } from "@/components/workspace/ui";

export default function MakerProductsPage() {
  return <VerifiedOnly>{(m) => <Products makerId={m.id} />}</VerifiedOnly>;
}

function Products({ makerId }: { makerId: string }) {
  const { repo } = useApp();
  const { data: products } = useData((r) => r.listMakerProducts(makerId), [makerId]);
  const [tab, setTab] = useState<"all" | ProductStatus>("all");
  const [del, setDel] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  if (!products) return <Skeleton className="h-[420px] w-full" />;
  const count = (s: ProductStatus) => products.filter((p) => p.status === s).length;
  const shown = tab === "all" ? products : products.filter((p) => p.status === tab);

  async function remove() {
    if (!del) return;
    setBusy(true);
    try {
      await repo.deleteProduct(del.id);
      toast.success(`${del.name} deleted`);
      setDel(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't delete. Products with orders can be moved to draft instead.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Products"
        title="Your products"
        description="New products are reviewed by the Swakriti team before they go live. Live products can be edited, restocked or taken offline any time."
        action={<ButtonLink href="/maker/products/new" size="sm"><Plus className="h-4 w-4" /> Add product</ButtonLink>}
      />
      {products.length === 0 ? (
        <EmptyState icon={<Package className="h-8 w-8" />} title="No products yet" description="Add your first handmade product. Good photos and a clear story sell best." action={<ButtonLink href="/maker/products/new">Add a product</ButtonLink>} />
      ) : (
        <Panel bodyClassName="pt-2">
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "all", label: "All", count: products.length },
              { value: "published", label: "Published", count: count("published") },
              { value: "pending_review", label: "Pending review", count: count("pending_review") },
              { value: "draft", label: "Drafts", count: count("draft") },
              { value: "out_of_stock", label: "Out of stock", count: count("out_of_stock") },
              ...(count("rejected") ? [{ value: "rejected" as const, label: "Needs changes", count: count("rejected") }] : []),
            ]}
          />
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th className="text-right">Price</Th>
                <Th className="text-right">Stock</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[4px] border border-line">
                        <CraftArt art={p.art[0]} imageUrl={p.imageUrls?.[0]} label={p.name} framed={false} />
                      </span>
                      <div className="min-w-0">
                        <Link href={`/maker/products/${p.id}`} className="font-medium hover:text-forest">{p.name}</Link>
                        {p.moderationNote && <p className="truncate text-xs text-terracotta">Note: {p.moderationNote}</p>}
                        {!p.moderationNote && <p className="truncate text-xs text-muted">{p.technique}</p>}
                      </div>
                    </div>
                  </Td>
                  <Td className="text-right tabular-nums">{inr(p.price)}</Td>
                  <Td className={p.stock <= 2 ? "text-right font-medium text-terracotta" : "text-right tabular-nums"}>{p.stock}</Td>
                  <Td>
                    <Badge tone={productStatusTone[p.status]}>{productStatusLabel[p.status]}</Badge>
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={`/maker/products/${p.id}`} className="rounded p-2 text-muted hover:bg-forest/5 hover:text-forest" aria-label={`Edit ${p.name}`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button onClick={() => setDel(p)} className="rounded p-2 text-muted hover:bg-terracotta/10 hover:text-terracotta" aria-label={`Delete ${p.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Panel>
      )}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={remove}
        loading={busy}
        tone="danger"
        title={`Delete ${del?.name ?? "product"}?`}
        description="This removes the listing permanently. If you only want to hide it for now, edit it and save it as a draft instead."
        confirmLabel="Delete product"
      />
    </div>
  );
}
