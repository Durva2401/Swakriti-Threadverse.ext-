import { businessRules, type Coupon } from "@/lib/config/business";

export function findCoupon(code: string | null | undefined): Coupon | undefined {
  if (!code) return undefined;
  return businessRules.coupons.find((c) => c.code === code.trim().toUpperCase());
}

export function couponError(code: string, subtotal: number): string | null {
  const c = findCoupon(code);
  if (!c) return "That code isn't valid.";
  if (subtotal < c.minSubtotal) return `This code needs a subtotal of at least ₹${c.minSubtotal.toLocaleString("en-IN")}.`;
  return null;
}

export function calculateTotals(subtotal: number, couponCode?: string | null) {
  const coupon = findCoupon(couponCode);
  let discount = 0;
  if (coupon && subtotal >= coupon.minSubtotal) {
    discount = coupon.kind === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  }
  discount = Math.min(discount, subtotal);
  const afterDiscount = subtotal - discount;
  const shipping =
    subtotal === 0 || afterDiscount >= businessRules.shipping.freeAbove ? 0 : businessRules.shipping.flatFee;
  return {
    subtotal,
    discount,
    couponCode: coupon && discount > 0 ? coupon.code : null,
    shipping,
    total: afterDiscount + shipping,
    freeShippingGap: Math.max(0, businessRules.shipping.freeAbove - afterDiscount),
  };
}
