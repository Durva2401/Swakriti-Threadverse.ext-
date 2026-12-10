"use client";

import { Calculator, Camera, Store } from "lucide-react";
import { Container } from "@/components/ui/misc";
import { LeadForm } from "@/components/site/lead-form";
import { ApplyCta } from "@/components/site/apply-cta";

const roles = [
  { icon: Store, t: "Store & Operations", d: "Own the storefront: listings, inventory, order flow, packaging and customer messages.", skills: "Organised, Excel/Sheets, customer-friendly" },
  { icon: Camera, t: "Content & Reach", d: "Tell the maker's story: product photography, reels, captions and campaigns.", skills: "Photography, writing, Instagram" },
  { icon: Calculator, t: "Finance & Pricing", d: "Make the numbers fair: costing, pricing, payouts and simple bookkeeping.", skills: "Commerce/finance students, spreadsheets" },
];

export default function JoinFreelancerPage() {
  return (
    <>
      <section className="bg-forest text-ivory">
        <Container className="py-20">
          <p className="eyebrow text-gold">Swakriti Talent Network</p>
          <h1 className="mt-3 max-w-3xl font-display text-[3rem] leading-[1.03] sm:text-[3.8rem]">Turn your skills into real-world impact.</h1>
          <p className="mt-5 max-w-2xl text-lg text-ivory/80">
            Join a three-person pod and help one artisan build a real online business. Paid work, mentorship, and outcomes you can put on your CV.
          </p>
        </Container>
      </section>
      <Container className="py-20">
        <div className="grid gap-6 md:grid-cols-3">
          {roles.map((r) => (
            <div key={r.t} className="rounded-[4px] border border-line bg-white/70 p-7">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sage text-forest"><r.icon className="h-5 w-5" /></span>
              <h3 className="mt-5 font-display text-2xl text-forest">{r.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/75">{r.d}</p>
              <p className="mt-4 text-xs text-muted">Good fit: {r.skills}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-16 max-w-3xl">
          <h2 className="font-display text-[2.2rem] text-forest">Apply to join</h2>
          <p className="mt-2 text-muted">We&apos;re recruiting 60 students from Vadodara colleges for the pilot. Applications are reviewed weekly.</p>
          <div className="mt-8">
            <ApplyCta role="freelancer" />
          </div>
          <p className="mt-10 font-display text-xl text-forest">Prefer a phone call first?</p>
          <div className="mt-4">
            <LeadForm
              kind="freelancer"
              detailLabel="Role you're applying for"
              options={roles.map((r) => r.t)}
              messageLabel="Your college, year, and a link to any work you're proud of"
              submitLabel="Submit application"
              successTitle="Application received"
              successBody="Thank you for applying. We'll email you about onboarding within a week."
            />
          </div>
        </div>
      </Container>
    </>
  );
}
