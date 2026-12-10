"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarDays, MapPin, Hammer, Leaf, HeartHandshake, UserX } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { formatDate } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { ProductCard } from "@/components/site/product-card";
import { ButtonLink } from "@/components/ui/button";
import { Avatar, Container, EmptyState, Skeleton, Stars, VerifiedBadge } from "@/components/ui/misc";

export default function MakerPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: maker, loading } = useData((r) => r.getMaker(slug), [slug]);
  const { data: products } = useData((r) => (maker ? r.listProducts({ makers: [maker.id] }) : Promise.resolve([])), [maker?.id]);
  const { data: reviews } = useData((r) => (maker ? r.listReviews({ makerId: maker.id }) : Promise.resolve([])), [maker?.id]);
  const { data: categories } = useData((r) => r.listCategories());
  const { data: shop } = useData((r) => (maker ? r.getShop(maker.id) : Promise.resolve(null)), [maker?.id]);

  if (loading) {
    return (
      <Container className="py-12">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="mt-6 h-10 w-1/3" />
      </Container>
    );
  }
  if (!maker) {
    return (
      <Container className="py-20">
        <EmptyState icon={<UserX className="h-8 w-8" />} title="Maker not found" description="This profile may not be public yet." action={<ButtonLink href="/makers">See all makers</ButtonLink>} />
      </Container>
    );
  }
  const category = categories?.find((c) => c.id === maker.categoryId);
  const avg = reviews?.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 0;

  return (
    <>
      <section className="relative border-b border-line">
        <div className="h-56 overflow-hidden sm:h-72">
          {shop?.bannerUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shop.bannerUrl} alt={`${maker.businessName} banner`} className="h-full w-full object-cover" />
          ) : (
            <CraftArt art={{ ...maker.art, bg: maker.art.bg }} label={`${maker.craft} workshop banner`} className="scale-[1.6]" />
          )}
        </div>
        <Container className="relative -mt-16 pb-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            {maker.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={maker.avatarUrl} alt={maker.name} className="h-32 w-32 shrink-0 rounded-full object-cover ring-8 ring-ivory" />
            ) : (
              <Avatar initials={maker.initials} tone={maker.portraitTone} size={128} className="ring-8 ring-ivory" />
            )}
            <div className="flex-1">
              <VerifiedBadge />
              <h1 className="mt-1 font-display text-[2.6rem] leading-tight text-forest sm:text-[3.2rem]">{maker.name}</h1>
              <p className="text-terracotta">{maker.businessName} · {category?.name}</p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {maker.city}, {maker.state}</span>
                <span className="flex items-center gap-1.5"><Hammer className="h-4 w-4" /> {maker.yearsOfExperience} years of {maker.craft.toLowerCase()}</span>
                {maker.verifiedAt && <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> Verified {formatDate(maker.verifiedAt, { month: "long", year: "numeric" })}</span>}
                {reviews && reviews.length > 0 && <span className="flex items-center gap-1.5"><Stars value={avg} /> {avg} ({reviews.length})</span>}
              </div>
            </div>
            <ButtonLink href="#shop" size="lg">Shop {maker.name.split(" ")[0]}&apos;s work</ButtonLink>
          </div>
        </Container>
      </section>

      <Container className="grid gap-14 py-16 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="font-display text-[1.7rem] leading-snug text-forest">“{maker.shortStory}”</p>
          <h2 className="eyebrow mt-10 text-terracotta">Biography</h2>
          <p className="mt-3 leading-relaxed text-charcoal/80">{maker.biography}</p>
          <h2 className="eyebrow mt-10 text-terracotta">Craft heritage</h2>
          <p className="mt-3 leading-relaxed text-charcoal/80">{maker.heritage}</p>
          <h2 className="eyebrow mt-10 text-terracotta">The making process</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-2">
            {maker.process.map((s, i) => (
              <li key={s} className="rounded-[4px] border border-line bg-white/70 p-5">
                <span className="font-display text-3xl text-gold">0{i + 1}</span>
                <p className="mt-2 text-sm leading-relaxed">{s}</p>
              </li>
            ))}
          </ol>
        </div>
        <aside className="space-y-6">
          <div className="rounded-[4px] border border-line bg-white p-6">
            <h3 className="flex items-center gap-2 font-display text-xl text-forest"><Leaf className="h-5 w-5 text-gold" /> Materials</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {maker.materials.map((m) => (
                <li key={m} className="rounded-full bg-sage px-3 py-1 text-sm text-forest">{m}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-[4px] bg-forest p-6 text-ivory">
            <h3 className="flex items-center gap-2 font-display text-xl"><HeartHandshake className="h-5 w-5 text-gold" /> Your impact</h3>
            <p className="mt-3 text-sm leading-relaxed text-ivory/80">{maker.impact}</p>
            <p className="mt-4 text-xs text-ivory/60">Every order sends 65% of the item value to {maker.name.split(" ")[0]} and 15% to the student team that supports them.</p>
          </div>
          <div className="rounded-[4px] border border-line bg-white p-6">
            <h3 className="font-display text-xl text-forest">What “Verified Maker” means</h3>
            <ul className="mt-3 space-y-2 text-sm text-charcoal/80">
              <li>✓ Identity checked against government ID</li>
              <li>✓ Workshop visited or video-verified</li>
              <li>✓ Craft process documented as handmade</li>
            </ul>
            <p className="mt-3 text-xs text-muted">Verification documents are private and never shown publicly.</p>
          </div>
        </aside>
      </Container>

      <section id="shop" className="border-t border-line py-16">
        <Container>
          <h2 className="mb-8 font-display text-3xl text-forest">Shop {maker.businessName}</h2>
          {products && products.length === 0 ? (
            <EmptyState title="New pieces are on the wheel" description={`${maker.name.split(" ")[0]} is preparing new work. Check back soon.`} />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {products?.map((p) => <ProductCard key={p.id} product={p} maker={maker} />)}
            </div>
          )}
        </Container>
      </section>

      <section className="pb-8">
        <Container>
          <h2 className="mb-6 font-display text-3xl text-forest">What customers say</h2>
          {reviews && reviews.length === 0 ? (
            <p className="text-sm text-muted">No reviews yet.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews?.slice(0, 6).map((r) => (
                <figure key={r.id} className="rounded-[4px] border border-line bg-white/70 p-5">
                  <Stars value={r.rating} />
                  <blockquote className="mt-2 text-sm leading-relaxed">“{r.body}”</blockquote>
                  <figcaption className="mt-3 text-xs text-muted">
                    {r.customerName} on <Link className="underline" href={`/products/${products?.find((p) => p.id === r.productId)?.slug ?? ""}`}>{products?.find((p) => p.id === r.productId)?.name ?? "a piece"}</Link>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
