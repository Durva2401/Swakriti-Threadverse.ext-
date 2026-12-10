"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShoppingBag, Hammer, GraduationCap, ShieldCheck, ArrowRight, FlaskConical } from "lucide-react";
import type { Role } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { demoAccounts } from "@/lib/auth/demo-auth";
import { Container } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

const icons: Record<Role, React.ElementType> = { customer: ShoppingBag, maker: Hammer, freelancer: GraduationCap, admin: ShieldCheck };

export default function DemoPage() {
  const { enterDemo, supabaseAvailable } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState<Role | null>(null);

  return (
    <div className="paper min-h-[calc(100vh-68px)]">
      <Container className="py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow inline-flex items-center gap-2 text-terracotta"><FlaskConical className="h-4 w-4" /> Explore demo</p>
          <h1 className="mt-3 font-display text-[2.8rem] leading-tight text-forest sm:text-[3.4rem]">See Swakriti from every side</h1>
          <p className="mt-4 text-muted">
            Pick a role to explore with realistic sample data. Orders, payments and payouts are simulated and saved only in this browser.
            {supabaseAvailable && " Your real account, if you have one, is not affected."}
          </p>
        </div>
        <div className="mx-auto mt-12 grid max-w-5xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {demoAccounts.map((a) => {
            const Icon = icons[a.role];
            return (
              <button
                key={a.role}
                disabled={!!busy}
                onClick={async () => {
                  setBusy(a.role);
                  await enterDemo(a.role);
                  router.push(a.landing);
                }}
                className={cn(
                  "group flex flex-col rounded-[4px] border border-line bg-white p-6 text-left transition-all hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-lg disabled:opacity-60",
                  a.role === "customer" && "ring-1 ring-gold",
                )}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sage text-forest">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-5 font-display text-2xl text-forest">{a.title}</span>
                <span className="text-xs text-muted">{a.fullName}</span>
                <span className="mt-3 flex-1 text-sm leading-relaxed text-charcoal/75">{a.description}</span>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-forest">
                  {busy === a.role ? "Opening…" : `Enter as ${a.title}`} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
                {a.role === "customer" && <span className="mt-3 text-[0.7rem] font-semibold uppercase tracking-wider text-[#7d6230]">Phase 1 · fully built</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-10 text-center text-xs text-muted">Demo mode uses mock authentication that is kept completely separate from real Supabase sign-in.</p>
      </Container>
    </div>
  );
}
