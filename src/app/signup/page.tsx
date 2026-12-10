"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { MailCheck, ShoppingBag, Hammer, GraduationCap } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { AuthShell, Divider } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name"),
    email: z.string().trim().email("Enter a valid email"),
    password: z.string().min(8, "Use at least 8 characters").regex(/\d/, "Include at least one number"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });
type Values = z.infer<typeof schema>;

const roles = [
  { id: "customer", label: "Shop handmade", icon: ShoppingBag, next: "/account" },
  { id: "maker", label: "Sell my craft", icon: Hammer, next: "/maker/onboarding" },
  { id: "freelancer", label: "Join a pod", icon: GraduationCap, next: "/freelancer/onboarding" },
] as const;

export default function SignupPage() {
  return (
    <Suspense>
      <Signup />
    </Suspense>
  );
}

function Signup() {
  const { signUp } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = roles.find((r) => r.id === params.get("role"))?.id ?? "customer";
  const [role, setRole] = useState<(typeof roles)[number]["id"]>(initialRole);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) });
  const e = formState.errors;
  const next = params.get("next") || roles.find((r) => r.id === role)!.next;

  async function onSubmit(v: Values) {
    try {
      const res = await signUp({ fullName: v.fullName, email: v.email, password: v.password, role });
      if (res.needsConfirmation) {
        setSentTo(v.email);
        return;
      }
      toast.success("Welcome to Swakriti!");
      router.replace(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create your account");
    }
  }

  if (sentTo) {
    return (
      <AuthShell title="Check your email" subtitle="One more step to activate your account.">
        <div className="rounded-[6px] border border-line bg-white p-6 text-center">
          <MailCheck className="mx-auto h-10 w-10 text-forest" />
          <p className="mt-4 text-sm">We sent a confirmation link to <strong>{sentTo}</strong>. Open it on this device to finish signing up.</p>
          <Link href="/login" className="mt-6 inline-block text-sm font-medium text-forest underline">Back to log in</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtitle={<>Already have one? <Link href="/login" className="font-medium text-forest underline">Log in</Link></>}>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">I want to</legend>
        <div className="grid grid-cols-3 gap-2">
          {roles.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRole(r.id)}
              aria-pressed={role === r.id}
              className={cn("flex flex-col items-center gap-1.5 rounded-[6px] border px-2 py-3 text-xs font-medium transition-colors", role === r.id ? "border-forest bg-sage text-forest" : "border-line bg-white hover:border-forest/40")}
            >
              <r.icon className="h-5 w-5" /> {r.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-5">
        <GoogleButton next={next} label="Sign up with Google" />
      </div>
      <Divider />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Full name" htmlFor="fullName" error={e.fullName?.message}>
          <Input id="fullName" autoComplete="name" {...register("fullName")} aria-invalid={!!e.fullName} />
        </Field>
        <Field label="Email" htmlFor="email" error={e.email?.message}>
          <Input id="email" type="email" autoComplete="email" {...register("email")} aria-invalid={!!e.email} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Password" htmlFor="password" error={e.password?.message}>
            <Input id="password" type="password" autoComplete="new-password" {...register("password")} aria-invalid={!!e.password} />
          </Field>
          <Field label="Confirm password" htmlFor="confirm" error={e.confirm?.message}>
            <Input id="confirm" type="password" autoComplete="new-password" {...register("confirm")} aria-invalid={!!e.confirm} />
          </Field>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>Create account</Button>
      </form>
      {role !== "customer" && (
        <p className="mt-4 text-xs text-muted">
          {role === "maker"
            ? "After signing up you'll fill in your maker application. You'll get the Verified Maker badge once our team approves it."
            : "After signing up you'll complete your freelancer profile. Admins approve applications before pod assignment."}
        </p>
      )}
    </AuthShell>
  );
}
