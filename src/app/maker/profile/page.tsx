"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { MakerWithPrivate } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useMakerCtx } from "@/components/workspace/maker-context";
import { Skeleton } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { PageHeader, Panel, lines } from "@/components/workspace/ui";

export default function MakerProfilePage() {
  const { maker, loading } = useMakerCtx();
  if (loading) return <Skeleton className="h-[480px] w-full" />;
  if (!maker) return <ButtonLink href="/maker/onboarding">Start your application</ButtonLink>;
  return <ProfileForm maker={maker} />;
}

function ProfileForm({ maker }: { maker: MakerWithPrivate }) {
  const { repo } = useApp();
  const [f, setF] = useState({
    fullName: maker.name,
    craft: maker.craft,
    years: String(maker.yearsOfExperience),
    biography: maker.biography,
    heritage: maker.heritage,
    impact: maker.impact,
    process: maker.process.join("\n"),
    materials: maker.materials.join("\n"),
  });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await repo.updateMakerProfile(maker.id, {
        fullName: f.fullName.trim(),
        craft: f.craft.trim(),
        yearsOfExperience: Number(f.years) || 0,
        biography: f.biography.trim(),
        heritage: f.heritage.trim(),
        impact: f.impact.trim(),
        process: lines(f.process),
        materials: lines(f.materials),
      });
      toast.success("Profile saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save}>
      <PageHeader eyebrow="Profile" title="Your craft story" description="This is what customers read on your maker page. Write it in your own words; your Content & Reach manager can help polish it." action={maker.verificationStatus === "approved" ? <ButtonLink href={`/makers/${maker.slug}`} variant="outline" size="sm">View public page</ButtonLink> : undefined} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="About you">
          <div className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name" htmlFor="n"><Input id="n" value={f.fullName} onChange={set("fullName")} /></Field>
              <Field label="Years of experience" htmlFor="y"><Input id="y" inputMode="numeric" value={f.years} onChange={set("years")} /></Field>
            </div>
            <Field label="Craft" htmlFor="c"><Input id="c" value={f.craft} onChange={set("craft")} /></Field>
            <Field label="Biography" htmlFor="b"><Textarea id="b" value={f.biography} onChange={set("biography")} className="min-h-40" /></Field>
          </div>
        </Panel>
        <Panel title="Your craft">
          <div className="grid gap-5">
            <Field label="Craft heritage" htmlFor="h" hint="Where the craft comes from and how it has been passed down"><Textarea id="h" value={f.heritage} onChange={set("heritage")} /></Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Making process" htmlFor="p" hint="One step per line"><Textarea id="p" value={f.process} onChange={set("process")} className="min-h-36" /></Field>
              <Field label="Materials" htmlFor="m" hint="One per line"><Textarea id="m" value={f.materials} onChange={set("materials")} className="min-h-36" /></Field>
            </div>
            <Field label="Impact" htmlFor="i" hint="Who your work supports"><Textarea id="i" value={f.impact} onChange={set("impact")} /></Field>
          </div>
        </Panel>
      </div>
      <div className="mt-6 flex justify-end"><Button type="submit" loading={saving}>Save profile</Button></div>
    </form>
  );
}
