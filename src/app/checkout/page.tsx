"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Banknote, CreditCard, Lock, ShieldCheck, ShoppingBag, Smartphone } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { useCart } from "@/lib/store/cart";
import { useCartDetails } from "@/lib/hooks/use-cart-details";
import { paymentProviders } from "@/lib/services/payments";
import { usePaymentSetup } from "@/lib/hooks/use-payment-setup";
import { payOrderWithRazorpay } from "@/lib/services/pay-order";
import { UpiQrDialog } from "@/components/site/upi-qr-dialog";
import type { PaymentMethod } from "@/lib/types";
import { cn, inr } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { OrderSummary } from "@/components/site/order-summary";
import { RequireAuth } from "@/components/site/require-auth";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Container, EmptyState, Skeleton } from "@/components/ui/misc";

const STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab",
  "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other",
];

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient's full name"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine((v) => /^(\+91)?[6-9]\d{9}$/.test(v), "Enter a 10-digit Indian mobile number"),
  line1: z.string().trim().min(5, "Enter house number and street"),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter your city"),
  state: z.string().min(2, "Choose a state"),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code"),
});
type Values = z.input<typeof schema>;

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <Checkout />
    </RequireAuth>
  );
}

const payIcons: Record<PaymentMethod, React.ReactNode> = {
  cod: <Banknote className="h-5 w-5" />,
  demo_online: <CreditCard className="h-5 w-5" />,
  razorpay: <Smartphone className="h-5 w-5" />,
};

function Checkout() {
  const { user, repo, mode } = useApp();
  const router = useRouter();
  const { rows, totals, loading } = useCartDetails();
  const clear = useCart((s) => s.clear);
  const lines = useCart((s) => s.lines);
  const couponCode = useCart((s) => s.couponCode);
  // Live (Supabase) mode: Razorpay + COD. Demo mode: Razorpay (TEST keys only) + COD + demo UPI QR.
  const pay = usePaymentSetup();
  const razorpayKeys = pay.razorpayKeyId && pay.razorpaySecret;
  const razorpayTestMode = pay.razorpayTestMode;
  // Why Razorpay can't be used right now (null when it can).
  const razorpayBlocker = !pay.loaded
    ? "Checking payment setup…"
    : !pay.razorpayKeyId
      ? "The server can't see NEXT_PUBLIC_RAZORPAY_KEY_ID in .env.local."
      : !pay.razorpaySecret
        ? "The server can't see RAZORPAY_KEY_SECRET in .env.local."
        : mode === "supabase" && !pay.supabaseServiceRole
          ? "The server can't see SUPABASE_SERVICE_ROLE_KEY in .env.local (needed to confirm payments)."
          : mode === "demo" && !razorpayTestMode
            ? "Demo mode only accepts Razorpay TEST keys (rzp_test_...)."
            : null;
  const razorpayHere = razorpayKeys && !razorpayBlocker;
  const providers = paymentProviders
    .filter((p) => (mode === "demo" ? true : p.id !== "demo_online"))
    .map((p) => (p.id === "razorpay" ? { ...p, available: Boolean(razorpayHere) } : p));
  const [method, setMethod] = useState<PaymentMethod>(mode === "demo" ? "demo_online" : "cod");
  const [picked, setPicked] = useState(false);
  useEffect(() => {
    // Default to Google Pay / UPI as soon as we know Razorpay is ready, unless the customer already chose.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (razorpayHere && !picked) setMethod("razorpay");
  }, [razorpayHere, picked]);
  const [placing, setPlacing] = useState(false);
  const [qrFor, setQrFor] = useState<Values | null>(null);

  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: user?.fullName ?? "",
      email: user?.email ?? "",
      phone: user?.isDemo ? "98250 12345" : "",
      line1: user?.isDemo ? "14, Shantikunj Society, Old Padra Road" : "",
      city: user?.isDemo ? "Vadodara" : "",
      state: user?.isDemo ? "Gujarat" : "",
      pincode: user?.isDemo ? "390020" : "",
    },
  });
  const e = formState.errors;

  async function onSubmit(raw: Values) {
    // Demo UPI QR: show the QR first, place the order once the (simulated) payment succeeds.
    if (method === "demo_online" && !qrFor) {
      setQrFor(raw);
      return;
    }
    const v = schema.parse(raw);
    if (!user) return;
    const over = rows.find((r) => r.line.quantity > r.product.stock);
    if (over) {
      toast.error(`Only ${over.product.stock} left of ${over.product.name}. Please update your cart.`);
      return;
    }
    setPlacing(true);
    let orderId: string | null = null;
    try {
      const order = await repo.placeOrder(user.id, {
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        address: { ...v, line2: v.line2 || undefined },
        couponCode,
        paymentMethod: method,
      });
      orderId = order.id;

      if (method === "razorpay") {
        let outcome;
        try {
          outcome = await payOrderWithRazorpay(order, mode, repo, (reason) => toast.error(reason));
        } catch (err) {
          // Payment may have gone through but verification failed: keep the order, show its status.
          toast.error(err instanceof Error ? err.message : "We couldn't confirm the payment.");
          clear();
          router.push(`/orders/${order.id}`);
          return;
        }
        if (outcome.status === "dismissed") {
          await repo.cancelOrder(order.id).catch(() => {});
          toast("Payment cancelled. Your cart is still here.");
          setPlacing(false);
          return;
        }
      }
      clear();
      setQrFor(null);
      router.push(`/orders/${order.id}?placed=1`);
    } catch (err) {
      setQrFor(null);
      if (orderId && method === "razorpay") await repo.cancelOrder(orderId).catch(() => {});
      toast.error(err instanceof Error ? err.message : "We couldn't place your order. Please try again.");
      setPlacing(false);
    }
  }

  if (loading) return <Container className="py-12"><Skeleton className="h-96" /></Container>;
  if (rows.length === 0) {
    return (
      <Container className="py-16">
        <EmptyState icon={<ShoppingBag className="h-8 w-8" />} title="Your cart is empty" description="Add something handmade before checking out." action={<ButtonLink href="/shop">Explore handmade</ButtonLink>} />
      </Container>
    );
  }

  return (
    <Container className="py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-[2.8rem] text-forest">Checkout</h1>
        <p className="flex items-center gap-1.5 text-sm text-muted"><Lock className="h-4 w-4" /> Secure checkout</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-10">
          <section>
            <h2 className="font-display text-2xl text-forest">1. Your details</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field label="Full name" htmlFor="fullName" error={e.fullName?.message}>
                <Input id="fullName" autoComplete="name" {...register("fullName")} aria-invalid={!!e.fullName} />
              </Field>
              <Field label="Phone number" htmlFor="phone" error={e.phone?.message} hint="For delivery updates on WhatsApp/SMS">
                <Input id="phone" type="tel" autoComplete="tel" placeholder="98250 12345" {...register("phone")} aria-invalid={!!e.phone} />
              </Field>
              <Field label="Email" htmlFor="email" error={e.email?.message} className="sm:col-span-2">
                <Input id="email" type="email" autoComplete="email" {...register("email")} aria-invalid={!!e.email} />
              </Field>
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl text-forest">2. Shipping address</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field label="House / flat, street" htmlFor="line1" error={e.line1?.message} className="sm:col-span-2">
                <Input id="line1" autoComplete="address-line1" {...register("line1")} aria-invalid={!!e.line1} />
              </Field>
              <Field label="Landmark / area (optional)" htmlFor="line2" className="sm:col-span-2">
                <Input id="line2" autoComplete="address-line2" {...register("line2")} />
              </Field>
              <Field label="City" htmlFor="city" error={e.city?.message}>
                <Input id="city" autoComplete="address-level2" {...register("city")} aria-invalid={!!e.city} />
              </Field>
              <Field label="PIN code" htmlFor="pincode" error={e.pincode?.message}>
                <Input id="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} {...register("pincode")} aria-invalid={!!e.pincode} />
              </Field>
              <Field label="State" htmlFor="state" error={e.state?.message} className="sm:col-span-2">
                <Select id="state" autoComplete="address-level1" {...register("state")} aria-invalid={!!e.state}>
                  <option value="">Choose a state</option>
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </Select>
              </Field>
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl text-forest">3. Payment</h2>
            <div className="mt-5 space-y-3" role="radiogroup" aria-label="Payment method">
              {providers.map((p) => (
                <label
                  key={p.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-4 rounded-[6px] border bg-white p-4 transition-colors",
                    method === p.id ? "border-forest ring-1 ring-forest" : "border-line hover:border-forest/40",
                    !p.available && "cursor-not-allowed opacity-50",
                  )}
                >
                  <input
                    type="radio"
                    name="payment"
                    className="mt-1 h-4 w-4 accent-forest"
                    checked={method === p.id}
                    disabled={!p.available}
                    onChange={() => { setPicked(true); setMethod(p.id); }}
                  />
                  <span className="text-forest">{payIcons[p.id]}</span>
                  <span className="flex-1">
                    <span className="block font-medium">{p.label}</span>
                    <span className="block text-sm text-muted">{p.description}</span>
                    {p.id === "razorpay" && razorpayBlocker && (
                      <span className="mt-1 block text-xs text-terracotta-700">
                        Not available yet: {razorpayBlocker} Fix it, then stop and restart <code>npm run dev</code>. <Link href="/setup" className="underline">Setup check</Link>
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </div>
            {method === "razorpay" && (
              <p className="mt-3 rounded-[6px] bg-sage px-4 py-3 text-sm text-forest">
                Google Pay opens on your phone to approve the payment. On a computer, scan the UPI QR with Google Pay or enter your UPI ID.
                {razorpayTestMode && " Test mode: no real money is charged. In the Razorpay window choose UPI and use success@razorpay."}
              </p>
            )}
            {method === "demo_online" && (
              <p className="mt-3 rounded-[6px] bg-gold/10 px-4 py-3 text-sm text-[#6d5428]">
                A sample UPI QR opens when you continue. This is simulated for the prototype and no money is charged.
                {!razorpayTestMode && " Add Razorpay TEST keys to .env.local to get a real, scannable Razorpay UPI QR."}
              </p>
            )}
          </section>
        </div>

        <OrderSummary
          totals={totals}
          cta={
            <>
              <Button type="submit" size="lg" className="w-full" loading={placing}>
                {method === "demo_online"
                  ? `Show UPI QR · ${inr(totals.total)}`
                  : method === "razorpay"
                    ? `Pay ${inr(totals.total)} with Google Pay / UPI`
                    : `Place order · ${inr(totals.total)}`}
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
                <ShieldCheck className="h-3.5 w-3.5" /> Prices and stock are re-checked when you place the order
                {mode === "demo" && " (demo)"}
              </p>
            </>
          }
        >
          <ul className="mt-4 space-y-3">
            {rows.map(({ line, product }) => (
              <li key={product.id} className="flex items-center gap-3 text-sm">
                <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-[3px] border border-line">
                  <CraftArt art={product.art[0]} imageUrl={product.imageUrls?.[0]} label={product.name} framed={false} />
                  <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-bl bg-forest px-1 text-[0.65rem] text-ivory">{line.quantity}</span>
                </span>
                <Link href={`/products/${product.slug}`} className="min-w-0 flex-1 truncate hover:text-forest">{product.name}</Link>
                <span className="font-medium">{inr(product.price * line.quantity)}</span>
              </li>
            ))}
          </ul>
        </OrderSummary>
      </form>
      <UpiQrDialog
        open={!!qrFor}
        amount={totals.total}
        busy={placing}
        onClose={() => !placing && setQrFor(null)}
        onPaid={() => qrFor && onSubmit(qrFor)}
      />
    </Container>
  );
}
