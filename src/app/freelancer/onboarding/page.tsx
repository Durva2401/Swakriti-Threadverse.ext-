"use client";

import { useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import type { FreelancerProfile } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useFreelancerCtx } from "@/components/workspace/freelancer-context";
import { roleLabel } from "@/lib/workspace/labels";
import { Skeleton } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/workspace/ui";
import { FreelancerForm } from "@/components/workspace/freelancer-form";

const ONBOARDING = [
  "I've read the Swakriti maker-first code of conduct: credit the maker, never misrepresent machine-made work as handmade.",
  "I understand pod earnings come from the 15% pod share and are paid after delivery.",
  "I'll respond to my pod and maker within one working day and flag blockers early.",
];

export default function FreelancerOnboardingPage() {
  const { me, loading } = useFreelancerCtx();
  if (loading) return <Skeleton className="h-[480px] w-full" />;
  if (!me) return <Application />;
  if (me.status === "applied") return <Status me={me} />;
  if (me.status === "onboarding") return <Onboarding me={me} />;
  if (me.status === "inactive") return <Panel title="Profile inactive"><p className="text-sm text-muted">Your profile isn&apos;t active right now. Write to us at hello@swakriti.in if you think this is a mistake.</p></Panel>;
  return (
    <div className="py-10 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-forest" />
      <p className="mt-4 font-display text-3xl text-forest">You&apos;re all set</p>
      <ButtonLink href="/freelancer" className="mt-6">Go to my workspace</ButtonLink>
    </div>
  );
}

function Application() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Join the Swakriti talent network" title="Turn your skills into real-world impact" description="Work in a three-person pod that runs a verified maker's online business. Real clients, real portfolio, paid from every sale." />
      <FreelancerForm submitLabel="Send application" />
    </div>
  );
}

function Status({ me }: { me: FreelancerProfile }) {
  return (
    <div className="mx-auto max-w-2xl py-6">
      <PageHeader eyebrow="Application" title="Thanks for applying" />
      <Panel>
        <p className="flex items-center gap-2 font-medium text-forest"><Clock className="h-4 w-4" /> Under review</p>
        <p className="mt-2 text-sm text-muted">
          We&apos;ve got your application for {roleLabel[me.role]} Manager. The team reviews new applications every week and will notify you here. Next comes a short onboarding, then you&apos;re matched to a pod.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <ButtonLink href="/freelancer/skills" size="sm">Build my skills profile</ButtonLink>
          <ButtonLink href="/freelancer/profile" variant="outline" size="sm">Edit application</ButtonLink>
        </div>
        <p className="mt-3 text-xs text-muted">Upload your resume, DigiLocker results and certificates so we can match you to the right pod faster.</p>
      </Panel>
    </div>
  );
}

function Onboarding({ me }: { me: FreelancerProfile }) {
  const { repo } = useApp();
  const [checked, setChecked] = useState<boolean[]>(ONBOARDING.map(() => false));
  const [busy, setBusy] = useState(false);
  async function finish() {
    setBusy(true);
    try {
      await repo.completeFreelancerOnboarding(me.id);
      toast.success("Welcome aboard. Your workspace is unlocked.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't finish onboarding");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Onboarding" title={`Welcome, ${me.name.split(" ")[0]}`} description="Your application was approved. Three quick commitments and you're in." />
      <Panel>
        <ul className="space-y-3">
          {ONBOARDING.map((t, i) => (
            <li key={i}>
              <label className="flex items-start gap-3 rounded-[6px] border border-line p-4 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-forest" checked={checked[i]} onChange={(e) => setChecked(checked.map((c, j) => (j === i ? e.target.checked : c)))} />
                {t}
              </label>
            </li>
          ))}
        </ul>
        <Button className="mt-6" onClick={finish} loading={busy} disabled={!checked.every(Boolean)}>Complete onboarding</Button>
      </Panel>
    </div>
  );
}
