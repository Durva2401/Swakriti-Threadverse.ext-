"use client";

import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Maker, Product } from "@/lib/types";
import { useCart } from "@/lib/store/cart";
import { useWishlist } from "@/lib/hooks/use-wishlist";
import { cn, inr } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { Stars, VerifiedBadge } from "@/components/ui/misc";

export function ProductCard({ product, maker, className }: { product: Product; maker?: Maker; className?: string }) {
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const { has, toggle } = useWishlist();
  const saved = has(product.id);
  const soldOut = product.stock <= 0;

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative overflow-hidden rounded-[4px] border border-line/70 bg-white">
        <Link href={`/products/${product.slug}`} className="block aspect-[4/5]" aria-label={product.name}>
          <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.035]">
            <CraftArt art={product.art[0]} imageUrl={product.imageUrls?.[0]} label={product.name} />
          </div>
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {soldOut && <span className="rounded-full bg-charcoal/85 px-2.5 py-1 text-[0.68rem] font-medium text-ivory">Sold out</span>}
          {!soldOut && product.stock <= 3 && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[0.68rem] font-medium text-terracotta">Only {product.stock} left</span>
          )}
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="rounded-full bg-terracotta px-2.5 py-1 text-[0.68rem] font-medium text-ivory">Festive price</span>
          )}
        </div>
        <button
          onClick={() => toggle(product.id, product.name)}
          className={cn(
            "absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm transition-all hover:scale-105",
            saved ? "text-terracotta" : "text-charcoal/70",
          )}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
        >
          <Heart className={cn("h-[18px] w-[18px]", saved && "fill-terracotta")} />
        </button>
        <button
          disabled={soldOut}
          onClick={() => {
            add(product.id, 1, product.stock);
            toast.success(`Added ${product.name} to your cart`, { action: { label: "View cart", onClick: () => setOpen(true) } });
          }}
          className="absolute inset-x-3 bottom-3 flex h-10 translate-y-1 items-center justify-center gap-1.5 rounded-[6px] bg-forest/95 text-sm font-medium text-ivory opacity-100 transition-all hover:bg-forest disabled:bg-charcoal/50 md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus:translate-y-0 md:focus:opacity-100"
        >
          <Plus className="h-4 w-4" /> {soldOut ? "Sold out" : "Add to cart"}
        </button>
      </div>
      <div className="mt-3.5 flex flex-1 flex-col">
        {maker && (
          <div className="mb-1 flex items-center justify-between gap-2">
            <Link href={`/makers/${maker.slug}`} className="truncate text-[0.78rem] text-muted hover:text-forest">
              {maker.name} · {maker.city.split(",")[0]}
            </Link>
            <VerifiedBadge compact className="shrink-0" />
          </div>
        )}
        <Link href={`/products/${product.slug}`} className="font-display text-[1.28rem] leading-tight text-charcoal hover:text-forest">
          {product.name}
        </Link>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="flex items-baseline gap-2">
            <span className="font-semibold">{inr(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs text-muted line-through">{inr(product.compareAtPrice)}</span>
            )}
          </span>
          {product.reviewCount > 0 && (
            <span className="flex items-center gap-1 text-xs text-muted">
              <Stars value={product.rating} size={12} /> ({product.reviewCount})
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="aspect-[4/5] animate-pulse rounded-[4px] bg-forest/[0.06]" />
      <div className="mt-3.5 h-3 w-1/2 animate-pulse rounded bg-forest/[0.06]" />
      <div className="mt-2 h-5 w-3/4 animate-pulse rounded bg-forest/[0.06]" />
      <div className="mt-2 h-4 w-1/4 animate-pulse rounded bg-forest/[0.06]" />
    </div>
  );
}
