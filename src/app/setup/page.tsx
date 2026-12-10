"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, CircleDashed } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

interface Status {
  supabaseUrl: boolean;
  supabaseAnonKey: boolean;
  supabaseServiceRole: boolean;
  razorpayKeyId: boolean;
  razorpayTestMode: boolean;
  razorpaySecret: boolean;
  ai?: { provider: string; model: string | null; keyVar: string | null; keyPresent: boolean };
}

function Row({ ok, label, hint, optional }: { ok: boolean | undefined; label: string; hint: string; optional?: boolean }) {
  const Icon = ok === undefined ? CircleDashed : ok ? CheckCircle2 : CircleAlert;
  return (
    <li className="flex gap-3 py-3">
      <Icon className={ok ? "mt-0.5 h-5 w-5 shrink-0 text-forest" : "mt-0.5 h-5 w-5 shrink-0 text-terracotta"} />
      <div>
        <p className="font-medium">{label} {optional && <span className="text-xs font-normal text-muted">(optional)</span>}</p>
        <p className="text-sm text-muted">{ok ? "Found." : hint}</p>
      </div>
    </li>
  );
}

/** A plain page that shows which build is running and which keys the app can see (yes/no only). */
export default function SetupPage() {
  const { mode, user, ready } = useApp();
  const [s, setS] = useState<Status | null>(null);
  useEffect(() => {
    fetch("/api/setup-status").then((r) => r.json()).then(setS).catch(() => setS(null));
  }, []);

  return (
    <Container className="max-w-3xl py-12">
      <p className="eyebrow text-terracotta">Setup check</p>
      <h1 className="mt-2 font-display text-[2.6rem] text-forest">Is everything connected?</h1>
      <p className="mt-2 text-sm text-muted">
        Build <b>{process.env.NEXT_PUBLIC_BUILD_TAG}</b> · Mode <b>{ready ? (mode === "demo" ? "Demo (sample data in this browser)" : "Live (Supabase)") : "…"}</b>
        {user && <> · Signed in as <b>{user.email}</b> ({user.role})</>}
      </p>

      <h2 className="mt-8 font-display text-2xl text-forest">Keys in .env.local</h2>
      <ul className="mt-2 divide-y divide-line rounded-[4px] border border-line bg-white px-5">
        <Row ok={s?.supabaseUrl} label="NEXT_PUBLIC_SUPABASE_URL" hint="Missing: the app runs in demo mode. Real login and Google sign-in need it." />
        <Row ok={s?.supabaseAnonKey} label="NEXT_PUBLIC_SUPABASE_ANON_KEY" hint="Missing: Supabase publishable key (sb_publishable_...)." />
        <Row ok={s?.razorpayKeyId} label="NEXT_PUBLIC_RAZORPAY_KEY_ID" hint="Missing: no Razorpay checkout or real UPI QR. Use a TEST key (rzp_test_...)." />
        <Row ok={s?.razorpaySecret} label="RAZORPAY_KEY_SECRET" hint="Missing: the server can't create or verify Razorpay payments." />
        <Row
          ok={s ? s.ai?.provider !== "rules" && s.ai?.keyPresent : undefined}
          label={s?.ai && s.ai.provider !== "rules" ? `${s.ai.keyVar} (skills parser: ${s.ai.provider}, ${s.ai.model})` : "GROQ_API_KEY (skills parser)"}
          hint={s?.ai && s.ai.provider !== "rules" ? `Missing: AI_PROVIDER is ${s.ai.provider} but ${s.ai.keyVar} isn't set, so keyword rules are used.` : "Missing: the skills parser uses keyword rules. Add a free Groq key (console.groq.com/keys) as GROQ_API_KEY."}
        />
        <Row ok={s?.supabaseServiceRole} label="SUPABASE_SERVICE_ROLE_KEY" hint="Missing: needed in live (Supabase) mode for Google Pay / UPI checkout to confirm payments." />
      </ul>
      {s?.razorpayKeyId && !s.razorpayTestMode && (
        <p className="mt-3 rounded-[6px] bg-terracotta/10 px-4 py-3 text-sm text-terracotta-700">Your Razorpay key is a LIVE key. Use a TEST key (rzp_test_...) while trying things out.</p>
      )}
      <p className="mt-3 text-xs text-muted">After editing .env.local, stop the server (Ctrl+C) and run <code>npm run dev</code> again.</p>

      <h2 className="mt-10 font-display text-2xl text-forest">Try it</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        <ButtonLink href="/login">Login / Google sign-in</ButtonLink>
        <ButtonLink href="/account" variant="secondary">My account dashboard</ButtonLink>
        <ButtonLink href="/shop" variant="secondary">Shop, then checkout</ButtonLink>
        <ButtonLink href="/demo" variant="outline">Explore demo roles</ButtonLink>
      </div>
      <p className="mt-6 text-sm text-muted">
        Demo logins (password <code>demo1234</code>): aarav.demo@swakriti.in (customer), nisha.demo@swakriti.in (maker),
        riya.demo@swakriti.in (freelancer), admin.demo@swakriti.in (admin). <Link href="/faq" className="underline">FAQ</Link>
      </p>
    </Container>
  );
}
