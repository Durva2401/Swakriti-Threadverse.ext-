"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useApp } from "@/lib/app-provider";
import { Container } from "@/components/ui/misc";
import { Logo } from "./logo";

const cols = [
  {
    title: "Shop",
    links: [
      ["All handmade", "/shop"],
      ["Pottery & Ceramics", "/shop?category=pottery-ceramics"],
      ["Textiles", "/shop?category=textiles"],
      ["Jewelry", "/shop?category=jewelry"],
      ["Home Decor", "/shop?category=home-decor"],
    ],
  },
  {
    title: "Swakriti",
    links: [
      ["About / Our Story", "/story"],
      ["Discover Makers", "/makers"],
      ["Become a Maker", "/become-a-maker"],
      ["Join as a Freelancer", "/join-freelancer"],
      ["Explore Demo", "/demo"],
    ],
  },
  {
    title: "Help",
    links: [
      ["FAQ", "/faq"],
      ["Contact", "/contact"],
      ["Track an order", "/account/orders"],
      ["Privacy Policy", "/privacy"],
      ["Terms", "/terms"],
    ],
  },
];

const socials = [
  { label: "Instagram", icon: (<><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" /></>) },
  { label: "Facebook", icon: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" /> },
  { label: "LinkedIn", icon: (<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7" /></>) },
  { label: "YouTube", icon: (<><rect x="2" y="5" width="20" height="14" rx="4" /><path d="M10 9l5 3-5 3z" /></>) },
];

export function Footer() {
  const { repo } = useApp();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!z.string().email().safeParse(email).success) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    try {
      await repo.subscribeNewsletter(email.trim().toLowerCase());
      toast.success("You're on the list. Maker stories, once a month.");
      setEmail("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't subscribe right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <footer className="mt-24 bg-forest text-ivory/85">
      <div className="motif-rule opacity-60" />
      <Container className="grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-sm font-display text-[1.45rem] leading-snug text-ivory">
            “Amazon sells products; Swakriti backs the maker behind them.”
          </p>
          <form onSubmit={subscribe} className="mt-8 max-w-sm">
            <label htmlFor="newsletter" className="text-sm font-medium text-ivory">
              Stories from the workshop, once a month
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="newsletter"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 min-w-0 flex-1 rounded-[6px] border border-ivory/20 bg-ivory/10 px-3.5 text-sm text-ivory placeholder:text-ivory/50 focus:border-gold focus:outline-none"
              />
              <button disabled={busy} className="h-11 rounded-[6px] bg-gold px-4 text-sm font-semibold text-forest-900 hover:bg-[#d3b47d] disabled:opacity-60">
                Subscribe
              </button>
            </div>
          </form>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {cols.map((c) => (
            <div key={c.title}>
              <p className="eyebrow mb-4 text-gold">{c.title}</p>
              <ul className="space-y-2.5">
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-ivory/75 transition-colors hover:text-ivory">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
      <div className="border-t border-ivory/10">
        <Container className="flex flex-col items-center justify-between gap-4 py-6 text-xs text-ivory/60 sm:flex-row">
          <p>© 2026 Swakriti · Vadodara, Gujarat, India · Prototype for a controlled pilot · <a href="/setup" className="underline underline-offset-2 hover:text-ivory">Build {process.env.NEXT_PUBLIC_BUILD_TAG}</a></p>
          <div className="flex items-center gap-4">
            {socials.map((s) => (
              <a key={s.label} href="#" aria-label={s.label} className="hover:text-ivory">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {s.icon}
                </svg>
              </a>
            ))}
          </div>
        </Container>
      </div>
    </footer>
  );
}
