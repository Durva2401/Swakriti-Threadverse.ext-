"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  productId: string;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  couponCode: string | null;
  open: boolean;
  add(productId: string, quantity?: number, max?: number): void;
  setQuantity(productId: string, quantity: number): void;
  remove(productId: string): void;
  clear(): void;
  setCoupon(code: string | null): void;
  setOpen(open: boolean): void;
}

// Cart lives in the browser for guests and signed-in users alike; the server
// re-prices everything at checkout, so nothing here is trusted.
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      couponCode: null,
      open: false,
      add: (productId, quantity = 1, max = 99) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === productId);
          const lines = existing
            ? s.lines.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(max, l.quantity + quantity) } : l))
            : [...s.lines, { productId, quantity: Math.min(max, quantity) }];
          return { lines };
        }),
      setQuantity: (productId, quantity) =>
        set((s) => ({
          lines: quantity <= 0 ? s.lines.filter((l) => l.productId !== productId) : s.lines.map((l) => (l.productId === productId ? { ...l, quantity } : l)),
        })),
      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [], couponCode: null }),
      setCoupon: (couponCode) => set({ couponCode }),
      setOpen: (open) => set({ open }),
    }),
    { name: "swakriti:cart:v1", partialize: (s) => ({ lines: s.lines, couponCode: s.couponCode }) },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.quantity, 0);
