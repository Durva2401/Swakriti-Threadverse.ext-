"use client";

import Link from "next/link";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/lib/store/cart";
import { useCartDetails } from "@/lib/hooks/use-cart-details";
import { inr } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { Qty } from "@/components/site/cart-drawer";
import { ButtonLink } from "@/components/ui/button";
import { OrderSummary } from "@/components/site/order-summary";
import { Container, EmptyState, Skeleton, VerifiedBadge } from "@/components/ui/misc";

export default function CartPage() {
  const { rows, totals, loading } = useCartDetails();
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  return (
    <Container className="py-12">
      <h1 className="font-display text-[2.8rem] text-forest">Your cart</h1>
      {loading ? (
        <Skeleton className="mt-8 h-64" />
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={<ShoppingBag className="h-8 w-8" />}
          title="Your cart is empty"
          description="Find something made by hand, with a story worth telling."
          action={<ButtonLink href="/shop">Continue shopping</ButtonLink>}
        />
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <ul className="divide-y divide-line border-y border-line">
              {rows.map(({ line, product, maker }) => (
                <li key={product.id} className="flex gap-5 py-6">
                  <Link href={`/products/${product.slug}`} className="h-32 w-26 shrink-0 overflow-hidden rounded-[3px] border border-line" style={{ width: 104 }}>
                    <CraftArt art={product.art[0]} imageUrl={product.imageUrls?.[0]} label={product.name} framed={false} />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-4">
                      <div>
                        <Link href={`/products/${product.slug}`} className="font-display text-xl leading-tight hover:text-forest">{product.name}</Link>
                        {maker && (
                          <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                            by <Link href={`/makers/${maker.slug}`} className="hover:underline">{maker.name}</Link> <VerifiedBadge compact />
                          </p>
                        )}
                        <p className="mt-1 text-sm text-muted">{inr(product.price)} each</p>
                      </div>
                      <p className="font-semibold">{inr(product.price * line.quantity)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <Qty value={line.quantity} max={product.stock} onChange={(q) => setQuantity(product.id, q)} />
                      <button onClick={() => remove(product.id)} className="flex items-center gap-1.5 text-sm text-muted hover:text-terracotta">
                        <Trash2 className="h-4 w-4" /> Remove
                      </button>
                    </div>
                    {line.quantity > product.stock && <p className="mt-2 text-xs text-terracotta">Only {product.stock} available. Please reduce the quantity.</p>}
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/shop" className="mt-6 inline-block text-sm font-medium text-forest hover:underline">← Continue shopping</Link>
          </div>
          <OrderSummary totals={totals} cta={<ButtonLink href="/checkout" size="lg" className="w-full">Proceed to checkout</ButtonLink>} />
        </div>
      )}
    </Container>
  );
}

