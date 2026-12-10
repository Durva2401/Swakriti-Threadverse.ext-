"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import type { MakerWithPrivate, Shop } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { VerifiedOnly } from "@/components/workspace/maker-context";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/workspace/ui";
import { ImagePicker } from "@/components/workspace/image-picker";

export default function MakerShopPage() {
  return <VerifiedOnly>{(m) => <ShopLoader maker={m} />}</VerifiedOnly>;
}

function ShopLoader({ maker }: { maker: MakerWithPrivate }) {
  const { data: shop } = useData((r) => r.getShop(maker.id), [maker.id]);
  if (shop === undefined) return <Skeleton className="h-[520px] w-full" />;
  if (!shop) return <p className="text-muted">Your shop is being set up.</p>;
  return <ShopEditor maker={maker} shop={shop} />;
}

function ShopEditor({ maker, shop }: { maker: MakerWithPrivate; shop: Shop }) {
  const { repo } = useApp();
  const [form, setForm] = useState({
    name: shop.name,
    description: shop.description,
    banner: shop.bannerUrl ? [shop.bannerUrl] : [],
    avatar: maker.avatarUrl ? [maker.avatarUrl] : [],
    shortStory: maker.shortStory,
    city: maker.city,
    state: maker.state,
  });
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) return toast.error("Give your shop a name");
    setSaving(true);
    try {
      await repo.updateShop(maker.id, { name: form.name.trim(), description: form.description.trim(), bannerUrl: form.banner[0] ?? null });
      await repo.updateMakerProfile(maker.id, { avatarUrl: form.avatar[0] ?? null, shortStory: form.shortStory.trim(), city: form.city.trim(), state: form.state.trim() });
      toast.success("Shop updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save}>
      <PageHeader
        eyebrow="My shop"
        title={form.name || "My shop"}
        description="How your storefront looks to customers. Changes appear on your public maker page."
        action={
          <>
            {shop.isPublished ? <Badge tone="forest">Live</Badge> : <Badge tone="gold">Not launched yet</Badge>}
            <ButtonLink href={`/makers/${maker.slug}`} variant="outline" size="sm">
              <ExternalLink className="h-4 w-4" /> Preview storefront
            </ButtonLink>
          </>
        }
      />
      {!shop.isPublished && (
        <p className="mb-6 rounded-[6px] bg-gold/10 px-4 py-3 text-sm text-[#6d5428]">
          Your store goes live when your pod completes the last starter kit step, &quot;Store published&quot;. Your profile is already visible because you&apos;re verified.
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Storefront">
          <div className="grid gap-5">
            <Field label="Shop name" htmlFor="name">
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Shop description" htmlFor="description">
              <Textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <Field label="Craft story (one line)" htmlFor="story" hint="Shown on your maker card across the marketplace.">
              <Input id="story" value={form.shortStory} onChange={(e) => setForm({ ...form, shortStory: e.target.value })} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Town or city" htmlFor="city">
                <Input id="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </Field>
              <Field label="State" htmlFor="state">
                <Input id="state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </Field>
            </div>
          </div>
        </Panel>
        <div className="grid gap-6 content-start">
          <Panel title="Store banner" description="Wide image, at least 1600 × 500">
            <ImagePicker kind="banner" value={form.banner} onChange={(banner) => setForm({ ...form, banner })} max={1} aspect="aspect-[16/5]" label="Upload banner" />
          </Panel>
          <Panel title="Profile photo" description="A friendly photo of you at work">
            <div className="w-40">
              <ImagePicker kind="avatar" value={form.avatar} onChange={(avatar) => setForm({ ...form, avatar })} max={1} label="Upload photo" />
            </div>
          </Panel>
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <Button type="submit" loading={saving}>Save shop</Button>
      </div>
    </form>
  );
}
