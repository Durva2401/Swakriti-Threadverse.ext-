import Link from "next/link";
import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { businessRules } from "@/lib/config/business";

export const metadata = { title: "Our Story" };

const pillars = [
  ["Maker verification and trust", "Every maker is verified in person: identity, workshop and craft. Buyers see a Verified Maker badge they can rely on."],
  ["Dedicated 3-person freelance pods", "Store & Operations, Content & Reach, and Finance & Pricing. Trained students who work with one maker at a time."],
  ["Standard store launch starter kit", "Profile, story, photography, catalogue, pricing, banner, social content and launch. Eight steps, tracked to completion."],
  ["Story-driven marketplace", "Every product page leads with the maker: who made it, where, how, and why it costs what it does."],
  ["Transparent split and payouts", `${businessRules.revenueSplit.makerPct}% of item value to the maker, ${businessRules.revenueSplit.podPct}% to their pod, ${businessRules.revenueSplit.platformPct}% to Swakriti. Shown on every order.`],
];

export default function StoryPage() {
  return (
    <>
      <section className="paper border-b border-line">
        <Container className="max-w-4xl py-20 text-center">
          <p className="eyebrow text-terracotta">Our story</p>
          <h1 className="mt-4 font-display text-[3rem] leading-[1.05] text-forest sm:text-[4rem]">
            Amazon sells products. Swakriti backs the maker behind them.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-charcoal/75">
            Swakriti (स्वकृति) means “one&apos;s own creation”. We started in Vadodara with a simple belief: the people who make India&apos;s most beautiful things deserve more than a follower count.
          </p>
        </Container>
      </section>
      <Container className="grid max-w-5xl gap-14 py-20 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-3xl text-forest">The problem we saw</h2>
          <p className="mt-4 leading-relaxed text-charcoal/80">
            Thousands of skilled artisans sell through Instagram and WhatsApp. They have the craft, but not the reach, the marketing time, or the trust signals that new buyers need.
          </p>
          <p className="mt-4 leading-relaxed text-charcoal/80">
            Those who move to large marketplaces end up competing on price with mass-produced imitations. Genuine handmade work, which takes days, cannot win a race to the bottom.
          </p>
        </div>
        <div>
          <h2 className="font-display text-3xl text-forest">What we&apos;re building</h2>
          <p className="mt-4 leading-relaxed text-charcoal/80">
            A curated, verified, multi-category handmade marketplace, combined with a managed workforce of trained student freelancers. Every verified maker gets their own three-person team to digitise products, run the storefront, create content and price fairly.
          </p>
          <p className="mt-4 leading-relaxed text-charcoal/80">
            Our pilot: {businessRules.pilot.targetMakers} verified makers in one craft cluster, supported by {businessRules.pilot.targetFreelancers} student freelancers from Vadodara&apos;s colleges.
          </p>
        </div>
      </Container>
      <section className="border-y border-line bg-sage/40 py-20">
        <Container className="max-w-5xl">
          <h2 className="font-display text-[2.4rem] text-forest">Five pillars</h2>
          <ol className="mt-10 space-y-px overflow-hidden rounded-[4px] bg-line">
            {pillars.map(([t, d], i) => (
              <li key={t} className="grid gap-4 bg-ivory p-6 sm:grid-cols-[80px_1fr_2fr] sm:items-baseline">
                <span className="font-display text-4xl text-gold">0{i + 1}</span>
                <h3 className="font-display text-2xl text-forest">{t}</h3>
                <p className="text-sm leading-relaxed text-charcoal/75">{d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
      <Container className="max-w-3xl py-20 text-center">
        <p className="font-display text-[1.8rem] leading-snug text-forest">
          Founded by Durva Desai in Vadodara, Gujarat. Pre-pilot, and looking for makers, students, college partners and gifting buyers who want to build this with us.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/makers">Meet the makers</ButtonLink>
          <ButtonLink href="/contact" variant="outline">Get in touch</ButtonLink>
        </div>
        <p className="mt-6 text-xs text-muted"><Link href="/shop" className="underline">Or start shopping</Link></p>
      </Container>
    </>
  );
}
