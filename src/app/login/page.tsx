"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import { AuthShell, Divider } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { dashboardFor } from "@/components/site/header";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type Values = z.infer<typeof schema>;

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function Login() {
  const { signIn, mode } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) });
  const e = formState.errors;

  async function onSubmit(v: Values) {
    try {
      const u = await signIn(v.email, v.password);
      toast.success(`Welcome back, ${u.fullName.split(" ")[0]}`);
      router.replace(next || dashboardFor[u.role]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't log in");
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle={<>New to Swakriti? <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-forest underline">Create an account</Link></>}>
      {params.get("error") && (
        <p role="alert" className="mb-5 rounded-[6px] bg-terracotta/10 px-4 py-3 text-sm text-terracotta-700">
          Sign-in didn&apos;t complete. Please try again.
        </p>
      )}
      <GoogleButton next={next || "/account"} />
      <Divider />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Email" htmlFor="email" error={e.email?.message}>
          <Input id="email" type="email" autoComplete="email" {...register("email")} aria-invalid={!!e.email} />
        </Field>
        <Field label="Password" htmlFor="password" error={e.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" {...register("password")} aria-invalid={!!e.password} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>Log in</Button>
      </form>
      <div className="mt-8 rounded-[6px] border border-dashed border-gold/60 bg-gold/5 p-4 text-sm">
        <p className="font-medium text-[#6d5428]">Just looking around?</p>
        <p className="mt-1 text-muted">
          Try Swakriti as a customer, maker, freelancer or admin with sample data.{" "}
          <Link href="/demo" className="font-medium text-forest underline">Explore Demo</Link>
        </p>
        {mode === "demo" && <p className="mt-2 text-xs text-muted">Demo accounts use the password <code className="rounded bg-white px-1">demo1234</code>.</p>}
      </div>
    </AuthShell>
  );
}
