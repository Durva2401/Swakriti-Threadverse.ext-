import Link from "next/link";
import { MapPin } from "lucide-react";
import type { Maker, Product } from "@/lib/types";
import { CraftArt } from "@/components/craft-art";
import { Avatar, VerifiedBadge } from "@/components/ui/misc";

export function MakerCard({ maker, products = [], categoryName }: { maker: Maker; products?: Product[]; categoryName?: string }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[4px] border border-line bg-white/70 transition-shadow hover:shadow-[0_10px_40px_-20px_rgba(23,61,50,0.35)]">
      <Link href={`/makers/${maker.slug}`} className="relative block aspect-[16/10] overflow-hidden">
        <div className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]">
          <CraftArt art={maker.art} label={`${maker.craft} by ${maker.name}`} />
        </div>
        <div className="absolute -bottom-7 left-5">
          <Avatar initials={maker.initials} tone={maker.portraitTone} size={60} className="ring-4 ring-white" />
        </div>
      </Link>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-10">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/makers/${maker.slug}`} className="font-display text-[1.45rem] leading-tight text-forest hover:underline">
              {maker.name}
            </Link>
            <p className="mt-0.5 text-[0.82rem] text-terracotta">{categoryName ?? maker.craft}</p>
          </div>
          <VerifiedBadge compact />
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5" /> {maker.city}, {maker.state}
        </p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-charcoal/80">{maker.shortStory}</p>
        {products.length > 0 && (
          <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
            {products.slice(0, 3).map((p) => (
              <Link key={p.id} href={`/products/${p.slug}`} className="h-14 w-12 overflow-hidden rounded-[3px] border border-line" title={p.name}>
                <CraftArt art={p.art[0]} imageUrl={p.imageUrls?.[0]} label={p.name} framed={false} />
              </Link>
            ))}
            <Link href={`/makers/${maker.slug}`} className="ml-auto text-xs font-medium text-forest hover:underline">
              {products.length} {products.length === 1 ? "piece" : "pieces"} →
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
