"use client";

import { Heart } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { ProductCard, ProductCardSkeleton } from "@/components/site/product-card";
import { EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

export default function WishlistPage() {
  const { user } = useApp();
  const { data: ids, loading } = useData((r) => r.getWishlist(user!.id), [user?.id]);
  const { data: products } = useData((r) => r.listProducts());
  const { data: makers } = useData((r) => r.listMakers());
  const list = (ids ?? []).map((id) => products?.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);

  return (
    <div>
      <h1 className="font-display text-[2.4rem] text-forest">Wishlist</h1>
      <div className="mt-6">
        {loading || !products ? (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={<Heart className="h-8 w-8" />} title="Your wishlist is empty" description="Tap the heart on any piece to save it for later." action={<ButtonLink href="/shop">Browse handmade</ButtonLink>} />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => <ProductCard key={p.id} product={p} maker={makers?.find((m) => m.id === p.makerId)} />)}
          </div>
        )}
      </div>
    </div>
  );
}
