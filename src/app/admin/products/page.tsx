"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { Product, ProductStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { productStatusLabel, productStatusTone } from "@/lib/workspace/labels";
import { inr } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form";
import { CraftArt } from "@/components/craft-art";
import { PageHeader, Panel, Table, Tabs, Td, Th } from "@/components/workspace/ui";

type Action = { product: Product; decision: "approve" | "reject" | "remove" };

export default function AdminProductsPage() {
  const { repo } = useApp();
  const { data } = useData(async (r) => {
    const [products, makers] = await Promise.all([r.listAllProducts(), r.listAllMakers()]);
    return { products, makers };
  });
  const [tab, setTab] = useState<"pending_review" | "published" | "out_of_stock" | "draft" | "rejected" | "all">("pending_review");
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const count = (s: ProductStatus) => data.products.filter((p) => p.status === s).length;
  const shown = tab === "all" ? data.products : data.products.filter((p) => p.status === tab);

  async function run() {
    if (!action) return;
    if (action.decision === "reject" && note.trim().length < 5) return toast.error("Tell the maker what to change");
    setBusy(true);
    try {
      await repo.moderateProduct(action.product.id, action.decision, note.trim() || undefined);
      toast.success(action.decision === "approve" ? `${action.product.name} is live` : action.decision === "reject" ? "Sent back to the maker" : "Unpublished");
      setAction(null);
      setNote("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the product");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Products" title="Product moderation" description="Every new listing is checked before it goes live, to keep the marketplace genuinely handmade." />
      <Panel bodyClassName="pt-2">
        <Tabs value={tab} onChange={setTab} options={[
          { value: "pending_review", label: "Pending review", count: count("pending_review") },
          { value: "published", label: "Published", count: count("published") },
          { value: "out_of_stock", label: "Out of stock", count: count("out_of_stock") },
          { value: "rejected", label: "Rejected", count: count("rejected") },
          { value: "draft", label: "Drafts", count: count("draft") },
          { value: "all", label: "All", count: data.products.length },
        ]} />
        <Table>
          <thead><tr><Th>Product</Th><Th>Maker</Th><Th className="text-right">Price</Th><Th className="text-right">Stock</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <Td>
                  <div className="flex items-center gap-3">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[4px] border border-line"><CraftArt art={p.art[0]} imageUrl={p.imageUrls?.[0]} label={p.name} framed={false} /></span>
                    <div className="min-w-0">
                      {p.status === "published" || p.status === "out_of_stock" ? <Link href={`/products/${p.slug}`} className="font-medium hover:text-forest">{p.name}</Link> : <span className="font-medium">{p.name}</span>}
                      <p className="max-w-[320px] truncate text-xs text-muted">{p.shortDescription || p.technique}</p>
                    </div>
                  </div>
                </Td>
                <Td>{data.makers.find((m) => m.id === p.makerId)?.name}</Td>
                <Td className="text-right tabular-nums">{inr(p.price)}</Td>
                <Td className="text-right tabular-nums">{p.stock}</Td>
                <Td><Badge tone={productStatusTone[p.status]}>{productStatusLabel[p.status]}</Badge></Td>
                <Td className="text-right">
                  <div className="flex justify-end gap-1.5">
                    {(p.status === "pending_review" || p.status === "rejected") && <Button size="sm" onClick={() => setAction({ product: p, decision: "approve" })}>Approve</Button>}
                    {p.status === "pending_review" && <Button size="sm" variant="outline" onClick={() => setAction({ product: p, decision: "reject" })}>Reject</Button>}
                    {(p.status === "published" || p.status === "out_of_stock") && <Button size="sm" variant="ghost" className="text-terracotta" onClick={() => setAction({ product: p, decision: "remove" })}>Remove</Button>}
                  </div>
                </Td>
              </tr>
            ))}
            {shown.length === 0 && <tr><Td colSpan={6} className="py-10 text-center text-muted">Nothing here.</Td></tr>}
          </tbody>
        </Table>
      </Panel>
      <Dialog open={!!action} onClose={() => setAction(null)} title={action ? `${action.decision === "approve" ? "Approve" : action.decision === "reject" ? "Reject" : "Remove"} ${action.product.name}` : ""}>
        {action && (
          <div className="space-y-4 px-6 py-5">
            <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
              <span className="relative block aspect-square overflow-hidden rounded border border-line"><CraftArt art={action.product.art[0]} imageUrl={action.product.imageUrls?.[0]} label={action.product.name} framed={false} /></span>
              <div className="text-sm">
                <p className="font-medium">{inr(action.product.price)} · {action.product.stock} in stock</p>
                <p className="mt-1 text-muted">{action.product.technique}</p>
                <p className="mt-2 line-clamp-4">{action.product.description}</p>
              </div>
            </div>
            <Field label={action.decision === "approve" ? "Note to maker (optional)" : "Reason (shown to the maker)"} htmlFor="note">
              <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setAction(null)}>Cancel</Button>
              <Button onClick={run} loading={busy} variant={action.decision === "approve" ? "primary" : "terracotta"}>Confirm</Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
