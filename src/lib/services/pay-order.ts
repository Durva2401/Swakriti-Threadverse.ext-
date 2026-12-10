"use client";

import type { Order } from "@/lib/types";
import type { DataMode, Repository } from "@/lib/data/repository";
import type { DemoRepository } from "@/lib/data/demo-repository";
import { payWithRazorpay, type RazorpayOutcome } from "./razorpay-checkout";

/**
 * Opens Razorpay Checkout for an order. In Supabase mode the server reads the amount
 * from the database; in demo mode (TEST keys only) the browser's demo order is sent and,
 * once the server verifies the signature, the demo order is marked paid.
 */
export async function payOrderWithRazorpay(order: Order, mode: DataMode, repo: Repository, onFailed?: (reason: string) => void): Promise<RazorpayOutcome> {
  if (mode !== "demo") return payWithRazorpay(order.id, onFailed);
  const out = await payWithRazorpay(order.id, onFailed, {
    orderNumber: order.orderNumber,
    amount: order.total,
    name: order.address.fullName,
    email: order.customerEmail,
    phone: order.address.phone,
  });
  if (out.status === "paid") await (repo as DemoRepository).confirmDemoPayment(order.id, out.paymentId);
  return out;
}
