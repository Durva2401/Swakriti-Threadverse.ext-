"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Heart, Truck, ShieldCheck, Hand, MapPin, ChevronRight, PackageX } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { useCart } from "@/lib/store/cart";
import { useWishlist } from "@/lib/hooks/use-wishlist";
import { calculateSplit } from "@/lib/services/revenue-split";
import { businessRules } from "@/lib/config/business";
import { cn, formatDate, inr } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { Qty } from "@/components/site/cart-drawer";
import { ProductCard } from "@/components/site/product-card";
import { ReviewForm } from "@/components/site/review-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar, Container, EmptyState, Skeleton, Stars, VerifiedBadge } from "@/components/ui/misc";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useApp();
  const { data: product, loading } = useData((r) => r.getProduct(slug), [slug]);
  const { data: makers } = useData((r) => r.listMakers());
  const { data: categories } = useData((r) => r.listCategories());
  const { data: reviews } = useData((r) => (product ? r.listReviews({ productId: product.id }) : Promise.resolve([])), [product?.id]);
  const { data: moreFromMaker } = useData(
    (r) => (product ? r.listProducts({ makers: [product.makerId] }) : Promise.resolve([])),
    [product?.id],
  );
  const { data: canReview } = useData(
    (r) => (product && user ? r.canReview(user.id, product.id) : Promise.resolve(false)),
    [product?.id, user?.id],
  );
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const { has, toggle } = useWishlist();
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);

  if (loading) {
    return (
      <Container className="grid gap-10 py-12 lg:grid-cols-2">
        <Skeleton className="aspect-[4/5]" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-32 w-full" />
        </div>
      </Container>
    );
  }
  if (!product) {
    return (
      <Container className="py-20">
        <EmptyState
          icon={<PackageX className="h-8 w-8" />}
          title="We couldn't find that piece"
          description="It may have sold out for good or been moved. There's plenty more handmade to discover."
          action={<ButtonLink href="/shop">Back to the shop</ButtonLink>}
        />
      </Container>
    );
  }

  const maker = makers?.find((m) => m.id === product.makerId);
  const category = categories?.find((c) => c.id === product.categoryId);
  const soldOut = product.stock <= 0;
  const saved = has(product.id);
  const split = calculateSplit(product.price);
  const gallery = product.imageUrls?.length ? product.imageUrls.map((u) => ({ url: u, art: product.art[0] })) : product.art.map((a) => ({ url: undefined, art: a }));

  return (
    <>
      <Container className="pt-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted">
          <Link href="/" className="hover:text-forest">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/shop" className="hover:text-forest">Shop</Link>
          {category && (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/shop?category=${category.slug}`} className="hover:text-forest">{category.name}</Link>
            </>
          )}
          <ChevronRight className="h-3 w-3" />
          <span className="text-charcoal">{product.name}</span>
        </nav>
      </Container>

      <Container className="grid gap-10 py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        {/* Gallery */}
        <div className="flex flex-col-reverse gap-4 self-start sm:flex-row sm:items-start">
          <div className="flex gap-3 sm:flex-col">
            {gallery.map((g, i) => (
              <button
                key={i}
                onClick={() => setActive(i)}
                className={cn("h-24 w-20 overflow-hidden rounded-[3px] border-2 transition-colors", i === active ? "border-forest" : "border-transparent opacity-70 hover:opacity-100")}
                aria-label={`Show image ${i + 1}`}
              >
                <CraftArt art={g.art} imageUrl={g.url} label={`${product.name}, view ${i + 1}`} framed={false} />
              </button>
            ))}
          </div>
          <div className="relative flex-1 overflow-hidden rounded-[4px] border border-line bg-white">
            <div className="aspect-[4/5]">
              <CraftArt art={gallery[active].art} imageUrl={gallery[active].url} label={product.name} />
            </div>
            {!product.imageUrls?.length && (
              <span className="absolute bottom-3 left-3 rounded-full bg-white/85 px-2.5 py-1 text-[0.65rem] text-muted">Illustration · maker photos coming soon</span>
            )}
          </div>
        </div>

        {/* Info */}
        <div>
          {maker && (
            <div className="flex items-center gap-2 text-sm">
              <Link href={`/makers/${maker.slug}`} className="font-medium text-terracotta hover:underline">{maker.businessName}</Link>
              <span className="text-line">|</span>
              <VerifiedBadge />
            </div>
          )}
          <h1 className="mt-3 font-display text-[2.4rem] leading-[1.05] text-forest sm:text-[2.9rem]">{product.name}</h1>
          <div className="mt-3 flex items-center gap-3">
            {product.reviewCount > 0 ? (
              <a href="#reviews" className="flex items-center gap-2 text-sm text-muted hover:text-forest">
                <Stars value={product.rating} /> {product.rating} · {product.reviewCount} {product.reviewCount === 1 ? "review" : "reviews"}
              </a>
            ) : (
              <span className="text-sm text-muted">No reviews yet</span>
            )}
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-[1.8rem] font-semibold">{inr(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-lg text-muted line-through">{inr(product.compareAtPrice)}</span>
            )}
            <span className="text-xs text-muted">incl. of all taxes</span>
          </div>
          <p className="mt-5 leading-relaxed text-charcoal/80">{product.description}</p>

          <p className={cn("mt-6 text-sm font-medium", soldOut ? "text-terracotta" : product.stock <= 3 ? "text-terracotta" : "text-forest")}>
            {soldOut ? "Sold out. The maker is making more." : product.stock <= 3 ? `Only ${product.stock} left in stock` : "In stock, ready to ship"}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!soldOut && <Qty value={qty} max={product.stock} onChange={(q) => setQty(Math.max(1, q))} />}
            <Button
              size="lg"
              className="flex-1"
              disabled={soldOut}
              onClick={() => {
                add(product.id, qty, product.stock);
                toast.success(`Added ${qty} × ${product.name} to your cart`, { action: { label: "View cart", onClick: () => setOpen(true) } });
              }}
            >
              Add to cart
            </Button>
            <Button
              size="lg"
              variant="terracotta"
              className="flex-1"
              disabled={soldOut}
              onClick={() => {
                add(product.id, qty, product.stock);
                router.push("/checkout");
              }}
            >
              Buy now
            </Button>
            <button
              onClick={() => toggle(product.id, product.name)}
              className={cn("flex h-12 w-12 items-center justify-center rounded-[6px] border border-line bg-white", saved ? "text-terracotta" : "text-charcoal")}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
            >
              <Heart className={cn("h-5 w-5", saved && "fill-terracotta")} />
            </button>
          </div>

          <ul className="mt-6 grid gap-3 rounded-[4px] border border-line bg-white/60 p-4 text-sm sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-forest" /> {product.shipsIn}</li>
            <li className="flex items-center gap-2"><Hand className="h-4 w-4 text-forest" /> Made by hand</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-forest" /> Verified maker</li>
          </ul>

          <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
            {[
              ["Craft technique", product.technique],
              ["Materials", product.materials.join(", ")],
              ["Dimensions", product.dimensions],
              ["Weight", product.weight],
              ["Care", product.care],
              ["Shipping", `${product.shipsIn}. Free shipping on orders above ${inr(businessRules.shipping.freeAbove)}, otherwise ${inr(businessRules.shipping.flatFee)}. Every piece is packed by hand in recycled material.`],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[140px_1fr] gap-4 py-3.5">
                <dt className="font-medium text-charcoal">{k}</dt>
                <dd className="text-charcoal/75">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>

      {/* Made by a real maker */}
      {maker && (
        <section className="mt-10 border-y border-line bg-sage/40 py-16">
          <Container className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="eyebrow text-terracotta">Made by a real maker</p>
              <div className="mt-4 flex items-center gap-4">
                <Avatar initials={maker.initials} tone={maker.portraitTone} size={64} />
                <div>
                  <Link href={`/makers/${maker.slug}`} className="font-display text-3xl text-forest hover:underline">{maker.name}</Link>
                  <p className="flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" />{maker.city}, {maker.state} · {maker.yearsOfExperience} years of {maker.craft.toLowerCase()}</p>
                </div>
              </div>
              <p className="mt-5 max-w-xl leading-relaxed text-charcoal/80">{maker.biography}</p>
              <h3 className="mt-6 font-display text-xl text-forest">Why this is genuinely handmade</h3>
              <ol className="mt-3 space-y-2">
                {maker.process.map((s, i) => (
                  <li key={s} className="flex gap-3 text-sm text-charcoal/80">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white font-display text-forest">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <ButtonLink href={`/makers/${maker.slug}`} variant="outline" className="mt-6">Read {maker.name.split(" ")[0]}&apos;s story</ButtonLink>
            </div>
            <div className="self-start rounded-[4px] border border-line bg-white p-6">
              <p className="eyebrow text-muted">Where your {inr(product.price)} goes</p>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full">
                <div className="bg-forest" style={{ width: `${split.makerPct}%` }} />
                <div className="bg-gold" style={{ width: `${split.podPct}%` }} />
                <div className="bg-terracotta" style={{ width: `${split.platformPct}%` }} />
              </div>
              <ul className="mt-5 space-y-3 text-sm">
                <SplitRow color="bg-forest" label={`${maker.name.split(" ")[0]}, the maker`} pct={split.makerPct} amount={split.makerShare} />
                <SplitRow color="bg-gold" label="Their 3-person freelance pod" pct={split.podPct} amount={split.podShare} />
                <SplitRow color="bg-terracotta" label="Swakriti platform" pct={split.platformPct} amount={split.platformShare} />
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted">{maker.impact}</p>
              <p className="mt-2 text-[0.7rem] leading-relaxed text-muted/80">Simplified split on item value. {businessRules.eligibleAmountNote}</p>
            </div>
          </Container>
        </section>
      )}

      {/* Reviews */}
      <section id="reviews" className="py-16">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="font-display text-3xl text-forest">Customer reviews</h2>
            {product.reviewCount > 0 && (
              <div className="mt-3 flex items-center gap-3">
                <span className="font-display text-5xl text-forest">{product.rating}</span>
                <div>
                  <Stars value={product.rating} size={18} />
                  <p className="text-sm text-muted">{product.reviewCount} verified {product.reviewCount === 1 ? "purchase" : "purchases"}</p>
                </div>
              </div>
            )}
            <p className="mt-4 text-sm text-muted">Only customers whose order has been delivered can leave a review.</p>
            {canReview && (
              <div className="mt-6">
                <ReviewForm productId={product.id} />
              </div>
            )}
          </div>
          <div>
            {reviews && reviews.length === 0 && (
              <EmptyState title="No reviews yet" description="Be the first to share how this piece feels in your home." />
            )}
            <ul className="divide-y divide-line">
              {reviews?.map((r) => (
                <li key={r.id} className="py-6 first:pt-0">
                  <div className="flex items-center justify-between">
                    <Stars value={r.rating} />
                    <span className="text-xs text-muted">{formatDate(r.createdAt)}</span>
                  </div>
                  <p className="mt-2 font-medium">{r.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-charcoal/80">{r.body}</p>
                  <p className="mt-2 text-xs text-muted">{r.customerName} · Verified purchase</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* More from this maker */}
      {maker && moreFromMaker && moreFromMaker.filter((p) => p.id !== product.id).length > 0 && (
        <section className="pb-8">
          <Container>
            <h2 className="mb-8 font-display text-3xl text-forest">More from {maker.name}</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
              {moreFromMaker.filter((p) => p.id !== product.id).slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} maker={maker} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}

function SplitRow({ color, label, pct, amount }: { color: string; label: string; pct: number; amount: number }) {
  return (
    <li className="flex items-center gap-3">
      <span className={cn("h-2.5 w-2.5 rounded-full", color)} />
      <span className="flex-1">{label}</span>
      <span className="text-muted">{pct}%</span>
      <span className="w-16 text-right font-medium">{inr(amount)}</span>
    </li>
  );
}
