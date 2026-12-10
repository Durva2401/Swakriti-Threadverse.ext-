"use client";

import { useState } from "react";
import { Tag, X } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/store/cart";
import { couponError, type calculateTotals } from "@/lib/services/pricing";
import { businessRules } from "@/lib/config/business";
import { inr } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function OrderSummary({
  totals,
  cta,
  children,
  editableCoupon = true,
}: {
  totals: ReturnType<typeof calculateTotals>;
  cta?: React.ReactNode;
  children?: React.ReactNode;
  editableCoupon?: boolean;
}) {
  const couponCode = useCart((s) => s.couponCode);
  const setCoupon = useCart((s) => s.setCoupon);
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return;
    const problem = couponError(c, totals.subtotal);
    if (problem) {
      setErr(problem);
      return;
    }
    setErr(null);
    setCoupon(c);
    setCode("");
    toast.success(`Coupon ${c} applied`);
  }

  return (
    <aside className="h-fit rounded-[4px] border border-line bg-white p-6 lg:sticky lg:top-24">
      <h2 className="font-display text-2xl text-forest">Order summary</h2>
      {children}
      {editableCoupon && (
        <div className="mt-5">
          {couponCode && totals.couponCode ? (
            <div className="flex items-center justify-between rounded-[6px] bg-sage px-3 py-2 text-sm text-forest">
              <span className="flex items-center gap-2"><Tag className="h-4 w-4" /> {couponCode}</span>
              <button onClick={() => setCoupon(null)} aria-label="Remove coupon"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <form onSubmit={apply}>
              <label htmlFor="coupon" className="text-sm font-medium">Coupon code</label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="coupon"
                  value={code}
                  onChange={(e) => { setCode(e.target.value); setErr(null); }}
                  placeholder="SWAKRITI10"
                  className="h-10 min-w-0 flex-1 rounded-[6px] border border-line px-3 text-sm uppercase focus:border-forest focus:outline-none"
                  aria-invalid={!!err}
                />
                <Button type="submit" variant="outline" size="sm" className="h-10">Apply</Button>
              </div>
              {err ? <p className="mt-1.5 text-xs text-terracotta">{err}</p> : (
                <p className="mt-1.5 text-xs text-muted">Demo codes: {businessRules.coupons.map((c) => c.code).join(", ")}</p>
              )}
              {couponCode && !totals.couponCode && <p className="mt-1.5 text-xs text-terracotta">{couponCode} needs a higher subtotal and isn&apos;t applied.</p>}
            </form>
          )}
        </div>
      )}
      <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{inr(totals.subtotal)}</dd></div>
        {totals.discount > 0 && <div className="flex justify-between text-forest"><dt>Discount ({totals.couponCode})</dt><dd>−{inr(totals.discount)}</dd></div>}
        <div className="flex justify-between">
          <dt className="text-muted">Shipping</dt>
          <dd>{totals.shipping === 0 ? <span className="text-forest">Free</span> : inr(totals.shipping)}</dd>
        </div>
        {totals.freeShippingGap > 0 && totals.subtotal > 0 && (
          <p className="text-xs text-muted">Add {inr(totals.freeShippingGap)} more for free shipping.</p>
        )}
        <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
          <dt>Total</dt><dd>{inr(totals.total)}</dd>
        </div>
        <p className="text-xs text-muted">Prices include applicable taxes.</p>
      </dl>
      {cta && <div className="mt-6">{cta}</div>}
    </aside>
  );
}
