"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, HandHeart, Search, ShoppingBag, Users, Store, Camera, Calculator } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { CraftArt } from "@/components/craft-art";
import { ProductCard, ProductCardSkeleton } from "@/components/site/product-card";
import { MakerCard } from "@/components/site/maker-card";
import { ButtonLink } from "@/components/ui/button";
import { Avatar, Container, DemoTag, SectionHeading, Skeleton, VerifiedBadge } from "@/components/ui/misc";
import { businessRules } from "@/lib/config/business";

// Gentle entrance on mount. Content is never hidden waiting for scroll.
const fade = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.2, 0.7, 0.2, 1] as const },
};

export default function HomePage() {
  const { data: categories } = useData((r) => r.listCategories());
  const { data: makers } = useData((r) => r.listMakers());
  const { data: products, loading } = useData((r) => r.listProducts({ featuredOnly: true, sort: "featured" }));
  const { data: allProducts } = useData((r) => r.listProducts());

  const featuredMakers = (makers ?? []).filter((m) => m.featured).slice(0, 3);
  const heroMaker = makers?.find((m) => m.slug === "hiralben-vankar");
  const catName = (id: string) => categories?.find((c) => c.id === id)?.name;

  return (
    <>
      {/* HERO */}
      <section className="paper relative overflow-hidden border-b border-line">
        <Container className="grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <p className="eyebrow mb-5 flex items-center gap-2 text-terracotta">
              <span className="h-px w-8 bg-terracotta" /> Verified handmade from India
            </p>
            <h1 className="font-display text-[2.9rem] leading-[1.02] text-forest sm:text-[3.6rem] lg:text-[4.3rem]">
              Every handmade piece has a story. <em className="text-terracotta">Every maker</em> deserves a future.
            </h1>
            <p className="mt-6 max-w-xl text-[1.06rem] leading-relaxed text-charcoal/75">
              Discover authentic Indian craftsmanship, support independent makers, and bring home products made with purpose.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/shop" size="lg">
                Explore Handmade <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/makers" size="lg" variant="outline">
                Meet Our Makers
              </ButtonLink>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6">
              {[
                ["100%", "Handmade, verified"],
                [`${businessRules.revenueSplit.makerPct}%`, "of item value to the maker"],
                ["3", "person team behind every maker"],
              ].map(([k, v]) => (
                <div key={v}>
                  <dt className="font-display text-3xl text-forest">{k}</dt>
                  <dd className="mt-1 text-xs leading-snug text-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.1 }}
            className="relative mx-auto grid w-full max-w-[560px] grid-cols-[1.25fr_1fr] gap-4"
          >
            <div className="row-span-2 overflow-hidden rounded-t-[999px] rounded-b-[4px] border border-line shadow-[0_30px_60px_-30px_rgba(23,61,50,0.45)]">
              <div className="aspect-[3/4.4] h-full">
                <CraftArt art={{ kind: "textile", base: "#9c3d2b", accent: "#e8c98f", bg: "#f3e6dc" }} label="Handwoven Kutch shawls stacked in a weaver's workshop" />
              </div>
            </div>
            <div className="overflow-hidden rounded-[4px] border border-line">
              <div className="aspect-square">
                <CraftArt art={{ kind: "vase", base: "#2f5d8a", accent: "#f2ede3", bg: "#e7ecef" }} label="Cobalt-painted Khurja pottery vase" framed={false} />
              </div>
            </div>
            <div className="overflow-hidden rounded-[4px] border border-line">
              <div className="aspect-square">
                <CraftArt art={{ kind: "diya", base: "#b8892f", accent: "#6e4d17", bg: "#f1e8d4" }} label="Hand-beaten brass diyas, lit" framed={false} />
              </div>
            </div>
            {heroMaker && (
              <Link
                href={`/makers/${heroMaker.slug}`}
                className="absolute -bottom-6 left-4 flex items-center gap-3 rounded-[6px] border border-line bg-white/95 px-4 py-3 shadow-lg backdrop-blur sm:left-8"
              >
                <Avatar initials={heroMaker.initials} tone={heroMaker.portraitTone} size={42} />
                <div>
                  <p className="text-sm font-medium">{heroMaker.name}</p>
                  <p className="text-xs text-muted">Weaver · {heroMaker.city}</p>
                </div>
                <VerifiedBadge compact className="ml-2" />
              </Link>
            )}
          </motion.div>
        </Container>
      </section>

      {/* CATEGORIES */}
      <section className="py-20">
        <Container>
          <SectionHeading
            eyebrow="Shop by craft"
            title="Eight living traditions, one curated home"
            action={<Link href="/shop" className="text-sm font-medium text-forest hover:underline">Browse everything →</Link>}
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {(categories ?? Array.from({ length: 8 }).map(() => null)).map((c, i) =>
              c ? (
                <motion.div key={c.id} {...fade} transition={{ ...fade.transition, delay: i * 0.04 }}>
                  <Link href={`/shop?category=${c.slug}`} className="group block overflow-hidden rounded-[4px] border border-line bg-white">
                    <div className="aspect-[4/3] overflow-hidden">
                      <div className="h-full transition-transform duration-700 group-hover:scale-105">
                        <CraftArt art={c.art} label={c.name} framed={false} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3.5">
                      <span className="font-display text-[1.2rem] leading-tight text-forest">{c.name}</span>
                      <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-1 group-hover:text-terracotta" />
                    </div>
                  </Link>
                </motion.div>
              ) : (
                <Skeleton key={i} className="aspect-[4/3.8]" />
              ),
            )}
          </div>
        </Container>
      </section>

      {/* FEATURED MAKERS */}
      <section className="border-y border-line bg-sage/40 py-20">
        <Container>
          <SectionHeading
            eyebrow="Featured makers"
            title="The hands behind the work"
            description="Every maker on Swakriti is verified in person: their identity, their workshop and their craft."
            action={<Link href="/makers" className="text-sm font-medium text-forest hover:underline">Discover all makers →</Link>}
          />
          <div className="grid gap-6 md:grid-cols-3">
            {featuredMakers.length
              ? featuredMakers.map((m) => (
                  <motion.div key={m.id} {...fade}>
                    <MakerCard maker={m} categoryName={catName(m.categoryId)} products={(allProducts ?? []).filter((p) => p.makerId === m.id)} />
                  </motion.div>
                ))
              : [0, 1, 2].map((i) => <Skeleton key={i} className="h-[420px]" />)}
          </div>
        </Container>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="py-20">
        <Container>
          <SectionHeading
            eyebrow="Featured handmade"
            title="Pieces we can't stop thinking about"
            action={<ButtonLink href="/shop" variant="outline" size="sm">Shop all</ButtonLink>}
          />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : (products ?? []).slice(0, 8).map((p) => <ProductCard key={p.id} product={p} maker={makers?.find((m) => m.id === p.makerId)} />)}
          </div>
        </Container>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-forest py-20 text-ivory">
        <Container>
          <div className="mb-12 max-w-2xl">
            <p className="eyebrow mb-3 text-gold">How Swakriti works</p>
            <h2 className="font-display text-[2.4rem] leading-tight sm:text-[2.8rem]">Buying handmade, the way it should feel</h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-[4px] bg-ivory/10 md:grid-cols-3">
            {[
              { icon: Search, t: "Discover authentic makers", d: "Read the story behind every piece: who made it, where, and how long it took." },
              { icon: ShoppingBag, t: "Shop meaningful handmade", d: "Fair prices set with the maker, never squeezed by mass-produced lookalikes." },
              { icon: HandHeart, t: "Support independent craft", d: `${businessRules.revenueSplit.makerPct}% of item value goes to the maker. Another ${businessRules.revenueSplit.podPct}% funds the team that helps them grow.` },
            ].map((s, i) => (
              <div key={s.t} className="bg-forest p-8">
                <div className="flex items-center gap-3">
                  <span className="font-display text-4xl text-gold">0{i + 1}</span>
                  <s.icon className="h-5 w-5 text-gold/80" />
                </div>
                <h3 className="mt-5 font-display text-2xl">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/70">{s.d}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* POD DIFFERENTIATOR */}
      <section className="py-20">
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div {...fade}>
            <p className="eyebrow mb-3 text-terracotta">What makes Swakriti different</p>
            <h2 className="font-display text-[2.4rem] leading-tight text-forest sm:text-[2.8rem]">
              Every verified maker gets a dedicated three-person team
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-muted">
              Trained student freelancers from Vadodara&apos;s colleges handle the work that keeps artisans off the internet, so the maker can keep making.
            </p>
            <Link href="/story" className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline">
              Read our story <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: Store, t: "Store & Operations", d: "Listings, inventory, orders and packaging." },
              { icon: Camera, t: "Content & Reach", d: "Photography, stories, reels and social." },
              { icon: Calculator, t: "Finance & Pricing", d: "Costing, fair pricing and payouts." },
            ].map((r, i) => (
              <motion.div key={r.t} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }} className="rounded-[4px] border border-line bg-white/70 p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sage text-forest">
                  <r.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl text-forest">{r.t}</h3>
                <p className="mt-1.5 text-sm text-muted">{r.d}</p>
              </motion.div>
            ))}
          </div>
        </Container>
      </section>

      {/* IMPACT */}
      <section className="border-y border-line bg-ivory-200 py-16">
        <Container>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-3xl text-forest">Our impact so far</h2>
            <DemoTag>Demo data · pre-pilot</DemoTag>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              [String(makers?.length ?? 12), "Makers supported"],
              [String(allProducts?.length ?? 26), "Products listed"],
              ["12", "Student freelancers engaged"],
              ["148", "Orders completed"],
            ].map(([k, v]) => (
              <div key={v} className="border-l-2 border-gold pl-5">
                <p className="font-display text-5xl text-forest">{k}</p>
                <p className="mt-1 text-sm text-muted">{v}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted">
            Illustrative figures for the prototype. Pilot target: {businessRules.pilot.targetMakers} verified makers and {businessRules.pilot.targetFreelancers} student freelancers in one craft cluster.
          </p>
        </Container>
      </section>

      {/* CTAs */}
      <section className="py-20">
        <Container className="grid gap-6 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-[4px] bg-terracotta p-10 text-ivory sm:p-12">
            <BadgeCheck className="absolute -right-6 -top-6 h-40 w-40 text-ivory/10" />
            <p className="eyebrow text-ivory/80">For makers</p>
            <h3 className="mt-3 max-w-md font-display text-[2.2rem] leading-tight">Your craft deserves more than a follower count.</h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory/80">
              Get verified, get a storefront, and get a team of three who handle photos, listings and pricing with you.
            </p>
            <ButtonLink href="/become-a-maker" className="mt-7 bg-ivory text-terracotta-700 hover:bg-white" size="lg">
              Start Your Maker Journey
            </ButtonLink>
          </div>
          <div className="relative overflow-hidden rounded-[4px] bg-forest p-10 text-ivory sm:p-12">
            <Users className="absolute -right-6 -top-6 h-40 w-40 text-ivory/10" />
            <p className="eyebrow text-gold">For students</p>
            <h3 className="mt-3 max-w-md font-display text-[2.2rem] leading-tight">Turn your skills into real-world impact.</h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory/75">
              Join a maker&apos;s pod as a Store, Content or Finance manager. Paid work, real outcomes, a portfolio that matters.
            </p>
            <ButtonLink href="/join-freelancer" className="mt-7 bg-gold text-forest-900 hover:bg-[#d3b47d]" size="lg">
              Join the Swakriti Talent Network
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
