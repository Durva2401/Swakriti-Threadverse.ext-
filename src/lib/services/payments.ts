/**
 * Payment service.
 *
 * - Razorpay (real, test or live keys): UPI with Google Pay first, cards, netbanking.
 *   Server routes in app/api/payments/razorpay create the order and verify the
 *   signature with RAZORPAY_KEY_SECRET, which never reaches the browser.
 * - Cash on Delivery.
 * - Demo online payment: simulated, no money moves (demo mode).
 */
import type { PaymentMethod, PaymentStatus } from "@/lib/types";

export interface PaymentResult {
  status: PaymentStatus;
  reference: string | null;
  message: string;
}

export interface PaymentProvider {
  id: PaymentMethod;
  label: string;
  description: string;
  available: boolean;
  pay(amount: number, orderNumber: string): Promise<PaymentResult>;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const codProvider: PaymentProvider = {
  id: "cod",
  label: "Cash on Delivery",
  description: "Pay in cash or UPI when your order arrives.",
  available: true,
  async pay() {
    return { status: "pending", reference: null, message: "Pay on delivery" };
  },
};

export const demoOnlineProvider: PaymentProvider = {
  id: "demo_online",
  label: "UPI QR (demo)",
  description: "Scan a sample UPI QR and simulate the payment. No money is charged.",
  available: true,
  async pay(_amount, orderNumber) {
    await wait(1200);
    return {
      status: "paid",
      reference: `DEMO-PAY-${orderNumber.replace(/\D/g, "")}`,
      message: "Demo payment approved (simulated, no money moved)",
    };
  },
};

export const razorpayProvider: PaymentProvider = {
  id: "razorpay",
  label: "Google Pay / UPI, cards & netbanking",
  description: "Pay securely through Razorpay. Google Pay opens on your phone, or scan a UPI QR on desktop.",
  available: Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID),
  async pay() {
    // Real payments go through payWithRazorpay() in razorpay-checkout.ts:
    // our server creates the Razorpay order and verifies the signature.
    throw new Error("Use payWithRazorpay() for Razorpay payments");
  },
};

export const paymentProviders: PaymentProvider[] = [razorpayProvider, codProvider, demoOnlineProvider];

export function getPaymentProvider(id: PaymentMethod) {
  const p = paymentProviders.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown payment method ${id}`);
  return p;
}
