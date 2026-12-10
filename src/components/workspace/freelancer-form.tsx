"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { FreelancerProfile, FreelancerRole } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { availabilityLabel, roleLabel, roleOrder } from "@/lib/workspace/labels";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Panel } from "@/components/workspace/ui";

const SKILLS: Record<FreelancerRole, string[]> = {
  store_ops: ["Catalogue management", "Order operations", "Inventory", "Customer support", "Packaging", "Logistics", "Listing SEO", "Excel"],
  content_reach: ["Product photography", "Reels", "Copywriting", "Storytelling", "Instagram", "Canva", "Video editing", "Hindi & Gujarati content"],
  finance_pricing: ["Costing", "Pricing strategy", "GST basics", "Bookkeeping", "Unit economics", "Payout reconciliation", "Sheets", "Tally"],
};
const roleBlurb: Record<FreelancerRole, string> = {
  store_ops: "Run the maker's storefront: listings, stock, orders and packing.",
  content_reach: "Tell the maker's story: photos, reels, captions and campaigns.",
  finance_pricing: "Make the numbers work: costing, fair pricing and payout checks.",
};
export function FreelancerForm({ me, submitLabel, onSaved }: { me?: FreelancerProfile | null; submitLabel: string; onSaved?: () => void }) {
  const { repo, user } = useApp();
  const [f, setF] = useState({
    fullName: me?.name ?? user?.fullName ?? "",
    college: me?.college ?? "",
    city: me?.city ?? "Vadodara",
    role: (me?.role ?? "store_ops") as FreelancerRole,
    skills: me?.skills ?? [],
    availability: me?.availability ?? "available",
    bio: me?.bio ?? "",
  });
  const [saving, setSaving] = useState(false);
  const roleLocked = !!me && me.status !== "applied";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (f.fullName.trim().length < 2) return toast.error("Enter your full name");
    if (f.college.trim().length < 2) return toast.error("Enter your college or university");
    if (f.skills.length === 0) return toast.error("Pick at least one skill");
    if (!user) return;
    setSaving(true);
    try {
      await repo.saveFreelancerApplication(user.id, user.email, { ...f, fullName: f.fullName.trim(), college: f.college.trim(), city: f.city.trim(), bio: f.bio.trim() }, me?.id);
      toast.success(me ? "Profile saved" : "Application sent");
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-6">
      <Panel title="Choose your role">
        <div className="grid gap-3 md:grid-cols-3">
          {roleOrder.map((r) => (
            <label key={r} className={cn("cursor-pointer rounded-[6px] border p-4", f.role === r ? "border-forest ring-1 ring-forest" : "border-line hover:border-forest/40", roleLocked && f.role !== r && "cursor-not-allowed opacity-50")}>
              <input type="radio" name="role" className="sr-only" checked={f.role === r} disabled={roleLocked} onChange={() => setF({ ...f, role: r, skills: [] })} />
              <p className="font-medium">{roleLabel[r]} Manager</p>
              <p className="mt-1 text-sm text-muted">{roleBlurb[r]}</p>
            </label>
          ))}
        </div>
        {roleLocked && <p className="mt-3 text-xs text-muted">Your role is set. Ask the Swakriti team if you want to switch.</p>}
      </Panel>
      <Panel title="About you">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name" htmlFor="fn"><Input id="fn" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
          <Field label="College or university" htmlFor="college"><Input id="college" value={f.college} onChange={(e) => setF({ ...f, college: e.target.value })} placeholder="MSU Baroda, Faculty of Commerce" /></Field>
          <Field label="City" htmlFor="city"><Input id="city" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
          <Field label="Availability" htmlFor="avail">
            <Select id="avail" value={f.availability} onChange={(e) => setF({ ...f, availability: e.target.value as FreelancerProfile["availability"] })}>
              {(Object.keys(availabilityLabel) as FreelancerProfile["availability"][]).map((a) => <option key={a} value={a}>{availabilityLabel[a]}</option>)}
            </Select>
          </Field>
          <Field label="Short bio" htmlFor="bio" className="sm:col-span-2" hint="What you've done before, links to a portfolio, languages you speak">
            <Textarea id="bio" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
          </Field>
        </div>
        <p className="mb-2 mt-5 text-sm font-medium">Skills</p>
        <div className="flex flex-wrap gap-2">
          {SKILLS[f.role].map((s) => {
            const on = f.skills.includes(s);
            return (
              <button type="button" key={s} onClick={() => setF({ ...f, skills: on ? f.skills.filter((x) => x !== s) : [...f.skills, s] })} aria-pressed={on} className={cn("rounded-full border px-3 py-1.5 text-sm", on ? "border-forest bg-forest text-ivory" : "border-line bg-white hover:border-forest/40")}>
                {s}
              </button>
            );
          })}
        </div>
      </Panel>
      <div className="flex justify-end"><Button type="submit" loading={saving}>{submitLabel}</Button></div>
    </form>
  );
}

