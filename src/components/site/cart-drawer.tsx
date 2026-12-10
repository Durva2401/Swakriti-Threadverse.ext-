"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/lib/store/cart";
import { useCartDetails } from "@/lib/hooks/use-cart-details";
import { inr } from "@/lib/utils";
import { businessRules } from "@/lib/config/business";
import { CraftArt } from "@/components/craft-art";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";

export function CartDrawer() {
  const open = useCart((s) => s.open);
  const setOpen = useCart((s) => s.setOpen);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const router = useRouter();
  const { rows, totals, loading } = useCartDetails();

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Your cart" side="right" description={rows.length ? `${rows.length} handmade ${rows.length === 1 ? "piece" : "pieces"}` : undefined}>
      {!loading && rows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={<ShoppingBag className="h-8 w-8" />}
            title="Your cart is empty"
            description="Every piece on Swakriti is made by hand by a verified maker."
            action={<Button onClick={() => { setOpen(false); router.push("/shop"); }}>Explore handmade</Button>}
          />
        </div>
      ) : (
        <div className="flex h-full flex-col">
          {totals.freeShippingGap > 0 && rows.length > 0 && (
            <div className="border-b border-line bg-sage/50 px-6 py-3 text-sm text-forest">
              Add {inr(totals.freeShippingGap)} more for free shipping.
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white">
                <div className="h-full bg-forest" style={{ width: `${Math.min(100, ((businessRules.shipping.freeAbove - totals.freeShippingGap) / businessRules.shipping.freeAbove) * 100)}%` }} />
              </div>
            </div>
          )}
          <ul className="flex-1 divide-y divide-line px-6">
            {rows.map(({ line, product, maker }) => (
              <li key={line.productId} className="flex gap-4 py-5">
                <Link href={`/products/${product.slug}`} onClick={() => setOpen(false)} className="h-24 w-20 shrink-0 overflow-hidden rounded-[3px] border border-line">
                  <CraftArt art={product.art[0]} imageUrl={product.imageUrls?.[0]} label={product.name} framed={false} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/products/${product.slug}`} onClick={() => setOpen(false)} className="font-display text-lg leading-tight hover:text-forest">
                    {product.name}
                  </Link>
                  {maker && <p className="text-xs text-muted">by {maker.name}</p>}
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <Qty value={line.quantity} max={product.stock} onChange={(q) => setQuantity(product.id, q)} />
                    <span className="font-semibold">{inr(product.price * line.quantity)}</span>
                  </div>
                </div>
                <button onClick={() => remove(product.id)} className="self-start p-1 text-muted hover:text-terracotta" aria-label={`Remove ${product.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="sticky bottom-0 border-t border-line bg-ivory px-6 py-5">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="font-semibold">{inr(totals.subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">Shipping and coupons are applied at checkout.</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => { setOpen(false); router.push("/cart"); }}>View cart</Button>
              <Button onClick={() => { setOpen(false); router.push("/checkout"); }}>Checkout</Button>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function Qty({ value, max, onChange }: { value: number; max: number; onChange: (q: number) => void }) {
  return (
    <div className="inline-flex h-9 items-center rounded-[6px] border border-line bg-white">
      <button onClick={() => onChange(value - 1)} className="flex h-full w-9 items-center justify-center text-muted hover:text-charcoal" aria-label="Decrease quantity">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-7 text-center text-sm font-medium" aria-live="polite">{value}</span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="flex h-full w-9 items-center justify-center text-muted hover:text-charcoal disabled:opacity-30"
        aria-label="Increase quantity"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
