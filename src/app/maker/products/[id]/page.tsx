"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import type { Category, Product, ProductStatus } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { productStatusLabel, productStatusTone } from "@/lib/workspace/labels";
import { businessRules } from "@/lib/config/business";
import { calculateSplit } from "@/lib/services/revenue-split";
import { inr } from "@/lib/utils";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader, Panel, lines } from "@/components/workspace/ui";
import { ImagePicker } from "@/components/workspace/image-picker";

export default function ProductEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <VerifiedOnly>{(m) => <Loader makerId={m.id} id={id} />}</VerifiedOnly>;
}

function Loader({ makerId, id }: { makerId: string; id: string }) {
  const { data } = useData(async (r) => {
    const [products, categories] = await Promise.all([r.listMakerProducts(makerId), r.listCategories()]);
    return { product: products.find((p) => p.id === id) ?? null, categories };
  }, [makerId, id]);
  if (!data) return <Skeleton className="h-[600px] w-full" />;
  if (id !== "new" && !data.product) return <p className="text-muted">That product wasn&apos;t found.</p>;
  return <Editor makerId={makerId} product={data.product} categories={data.categories} />;
}

function Editor({ makerId, product, categories }: { makerId: string; product: Product | null; categories: Category[] }) {
  const { repo } = useApp();
  const router = useRouter();
  const live = product?.status === "published" || product?.status === "out_of_stock";
  const [f, setF] = useState({
    name: product?.name ?? "",
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    shortDescription: product?.shortDescription ?? "",
    description: product?.description ?? "",
    price: product ? String(product.price) : "",
    compareAtPrice: product?.compareAtPrice ? String(product.compareAtPrice) : "",
    stock: product ? String(product.stock) : "1",
    technique: product?.technique ?? "",
    materials: product?.materials.join("\n") ?? "",
    dimensions: product?.dimensions ?? "",
    weight: product?.weight ?? "",
    care: product?.care ?? "",
    shipsIn: product?.shipsIn ?? "Ships in 3 to 5 days",
    images: product?.imageUrls ?? [],
  });
  const [saving, setSaving] = useState<ProductStatus | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const price = Number(f.price) || 0;
  const split = calculateSplit(price);

  async function save(status: ProductStatus) {
    if (f.name.trim().length < 3) return toast.error("Enter a product name");
    if (!(price > 0)) return toast.error("Enter a price in rupees");
    if (!(Number(f.stock) >= 0)) return toast.error("Enter how many you have in stock");
    if (status === "pending_review") {
      if (f.shortDescription.trim().length < 10) return toast.error("Add a one-line description");
      if (f.description.trim().length < 40) return toast.error("Describe the product in a few sentences");
      if (!f.technique.trim()) return toast.error("Name the craft technique");
    }
    setSaving(status);
    try {
      await repo.saveProduct(
        makerId,
        {
          name: f.name.trim(),
          categoryId: f.categoryId,
          shortDescription: f.shortDescription.trim(),
          description: f.description.trim(),
          price,
          compareAtPrice: Number(f.compareAtPrice) || null,
          stock: Math.floor(Number(f.stock)),
          technique: f.technique.trim(),
          materials: lines(f.materials),
          dimensions: f.dimensions.trim(),
          weight: f.weight.trim(),
          care: f.care.trim(),
          shipsIn: f.shipsIn.trim(),
          status,
          imageUrls: f.images,
        },
        product?.id,
      );
      toast.success(status === "pending_review" ? "Sent for review. We'll notify you when it's live." : status === "draft" ? "Saved as draft" : "Product updated");
      router.push("/maker/products");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save the product");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div>
      <ButtonLink href="/maker/products" variant="link" size="sm" className="mb-2">
        <ArrowLeft className="h-4 w-4" /> Products
      </ButtonLink>
      <PageHeader
        eyebrow={product ? "Edit product" : "New product"}
        title={f.name || "Untitled product"}
        action={product && <Badge tone={productStatusTone[product.status]}>{productStatusLabel[product.status]}</Badge>}
      />
      {product?.moderationNote && (
        <p className="mb-6 rounded-[6px] border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm">
          <span className="font-medium text-terracotta-700">Note from the Swakriti team: </span>
          {product.moderationNote}
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          <Panel title="Photos" description="Up to 5. Natural light, plain background; the first is the cover.">
            <ImagePicker kind="product" value={f.images} onChange={(images) => setF((x) => ({ ...x, images }))} max={5} />
            {f.images.length === 0 && <p className="mt-3 text-xs text-muted">No photos yet. We&apos;ll show a craft illustration until you add some.</p>}
          </Panel>
          <Panel title="Details">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Product name" htmlFor="name" className="sm:col-span-2">
                <Input id="name" value={f.name} onChange={set("name")} />
              </Field>
              <Field label="Category" htmlFor="cat">
                <Select id="cat" value={f.categoryId} onChange={set("categoryId")}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Craft technique" htmlFor="technique" hint="e.g. Wheel-thrown, hand-painted underglaze">
                <Input id="technique" value={f.technique} onChange={set("technique")} />
              </Field>
              <Field label="One-line description" htmlFor="short" className="sm:col-span-2">
                <Input id="short" value={f.shortDescription} onChange={set("shortDescription")} />
              </Field>
              <Field label="Full description" htmlFor="desc" className="sm:col-span-2" hint="How it's made, who made it, how to use it.">
                <Textarea id="desc" value={f.description} onChange={set("description")} className="min-h-36" />
              </Field>
              <Field label="Materials" htmlFor="materials" hint="One per line">
                <Textarea id="materials" value={f.materials} onChange={set("materials")} />
              </Field>
              <div className="grid gap-5">
                <Field label="Dimensions" htmlFor="dim">
                  <Input id="dim" value={f.dimensions} onChange={set("dimensions")} placeholder="20 cm tall, 12 cm wide" />
                </Field>
                <Field label="Weight" htmlFor="weight">
                  <Input id="weight" value={f.weight} onChange={set("weight")} placeholder="650 g" />
                </Field>
              </div>
              <Field label="Care instructions" htmlFor="care">
                <Input id="care" value={f.care} onChange={set("care")} />
              </Field>
              <Field label="Shipping time" htmlFor="ships">
                <Input id="ships" value={f.shipsIn} onChange={set("shipsIn")} />
              </Field>
            </div>
          </Panel>
        </div>
        <div className="grid content-start gap-6">
          <Panel title="Price and inventory">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
              <Field label="Price (₹)" htmlFor="price">
                <Input id="price" inputMode="numeric" value={f.price} onChange={set("price")} />
              </Field>
              <Field label="Compare-at price (₹, optional)" htmlFor="cmp" hint="Shown struck through, e.g. a festive offer">
                <Input id="cmp" inputMode="numeric" value={f.compareAtPrice} onChange={set("compareAtPrice")} />
              </Field>
              <Field label="In stock" htmlFor="stock">
                <Input id="stock" inputMode="numeric" value={f.stock} onChange={set("stock")} />
              </Field>
            </div>
            {price > 0 && (
              <div className="mt-5 rounded-[6px] bg-sage/60 p-4 text-sm">
                <p className="font-medium text-forest">On each sale at {inr(price)}</p>
                <dl className="mt-2 space-y-1">
                  <div className="flex justify-between"><dt>You receive ({businessRules.revenueSplit.makerPct}%)</dt><dd className="font-medium tabular-nums">{inr(split.makerShare)}</dd></div>
                  <div className="flex justify-between text-muted"><dt>Your pod ({businessRules.revenueSplit.podPct}%)</dt><dd className="tabular-nums">{inr(split.podShare)}</dd></div>
                  <div className="flex justify-between text-muted"><dt>Swakriti ({businessRules.revenueSplit.platformPct}%)</dt><dd className="tabular-nums">{inr(split.platformShare)}</dd></div>
                </dl>
                <p className="mt-2 text-xs text-muted">Before coupons. Shipping and GST are handled separately.</p>
              </div>
            )}
          </Panel>
          <Panel title={live ? "Save" : "Publish"}>
            {live ? (
              <div className="grid gap-2">
                <Button onClick={() => save(Number(f.stock) > 0 ? "published" : "out_of_stock")} loading={saving === "published" || saving === "out_of_stock"}>Save changes</Button>
                <Button variant="outline" onClick={() => save("draft")} loading={saving === "draft"}>Take offline (move to draft)</Button>
                <p className="text-xs text-muted">Live products stay live when you edit price, stock or details.</p>
              </div>
            ) : (
              <div className="grid gap-2">
                <Button onClick={() => save("pending_review")} loading={saving === "pending_review"}>Submit for review</Button>
                <Button variant="outline" onClick={() => save("draft")} loading={saving === "draft"}>Save as draft</Button>
                <p className="text-xs text-muted">Our team checks every new listing to keep Swakriti genuinely handmade, usually within a day.</p>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
