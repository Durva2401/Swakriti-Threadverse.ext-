"use client";

import { BadgeCheck, Camera, IndianRupee, Store, Users } from "lucide-react";
import { categories } from "@/lib/seed";
import { businessRules } from "@/lib/config/business";
import { Container } from "@/components/ui/misc";
import { LeadForm } from "@/components/site/lead-form";
import { ApplyCta } from "@/components/site/apply-cta";

export default function BecomeMakerPage() {
  return (
    <>
      <section className="bg-terracotta text-ivory">
        <Container className="grid gap-10 py-20 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow text-ivory/80">Become a maker</p>
            <h1 className="mt-3 font-display text-[3rem] leading-[1.03] sm:text-[3.8rem]">Your craft deserves more than a follower count.</h1>
            <p className="mt-5 max-w-xl text-lg text-ivory/85">
              Get verified, get a storefront, and get a dedicated team of three who handle listings, photos and pricing with you. You keep making.
            </p>
          </div>
          <div className="rounded-[4px] bg-ivory/10 p-6 backdrop-blur">
            <p className="font-display text-5xl">{businessRules.revenueSplit.makerPct}%</p>
            <p className="mt-1 text-sm text-ivory/80">of every sale&apos;s item value goes straight to you. {businessRules.revenueSplit.podPct}% pays your pod. No listing fees.</p>
          </div>
        </Container>
      </section>
      <Container className="py-20">
        <div className="grid gap-6 md:grid-cols-4">
          {[
            [BadgeCheck, "Get verified", "Share ID, workshop and craft evidence. We visit or video-call. Documents stay private."],
            [Users, "Meet your pod", "A Store, a Content and a Finance manager, assigned to you."],
            [Camera, "Launch with a starter kit", "Story, photography, catalogue, pricing and banner, done together."],
            [IndianRupee, "Sell and get paid", "Transparent split on every order, tracked payouts."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Store;
            return (
              <div key={t as string} className="rounded-[4px] border border-line bg-white/70 p-6">
                <I className="h-6 w-6 text-terracotta" />
                <h3 className="mt-4 font-display text-xl text-forest">{t as string}</h3>
                <p className="mt-1.5 text-sm text-muted">{d as string}</p>
              </div>
            );
          })}
        </div>
        <div className="mx-auto mt-16 max-w-3xl">
          <h2 className="font-display text-[2.2rem] text-forest">Start your maker journey</h2>
          <p className="mt-2 text-muted">
            Tell us about your craft. We&apos;re onboarding {businessRules.pilot.targetMakers} makers for our first pilot and will call you within a week. Apply online below, or leave your number and we&apos;ll call you.
          </p>
          <div className="mt-8">
            <ApplyCta role="maker" />
          </div>
          <p className="mt-10 font-display text-xl text-forest">Prefer a phone call first?</p>
          <div className="mt-4">
            <LeadForm
              kind="maker"
              detailLabel="Your craft"
              options={[...categories.map((c) => c.name), "Something else"]}
              messageLabel="Tell us about your work (how long you've been making, where you sell today)"
              submitLabel="Send my details"
              successTitle="Thank you. We'll be in touch."
              successBody="Someone from the Swakriti team will call you within a week to talk about your craft and next steps."
            />
          </div>
        </div>
      </Container>
    </>
  );
}
