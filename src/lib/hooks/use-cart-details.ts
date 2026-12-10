"use client";

import { useMemo } from "react";
import { useMounted } from "./use-mounted";
import { useCart } from "@/lib/store/cart";
import { useData } from "./use-data";
import { calculateTotals } from "@/lib/services/pricing";

/** Joins cart lines with live product data and computes totals. */
export function useCartDetails() {
  const lines = useCart((s) => s.lines);
  const couponCode = useCart((s) => s.couponCode);
  const mounted = useMounted();
  const { data: products, loading: l1 } = useData((r) => r.listProducts(), []);
  const { data: makers, loading: l2 } = useData((r) => r.listMakers(), []);

  return useMemo(() => {
    const rows = (mounted ? lines : [])
      .map((line) => {
        const product = products?.find((p) => p.id === line.productId);
        return product ? { line, product, maker: makers?.find((m) => m.id === product.makerId) } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const subtotal = rows.reduce((s, r) => s + r.product.price * r.line.quantity, 0);
    return { rows, totals: calculateTotals(subtotal, couponCode), couponCode, loading: !mounted || l1 || l2 };
  }, [mounted, lines, products, makers, couponCode, l1, l2]);
}
