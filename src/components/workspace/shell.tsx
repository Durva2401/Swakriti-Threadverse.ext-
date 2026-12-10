"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import type { Role } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { RequireAuth } from "@/components/site/require-auth";
import { DemoTag } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** hidden until the workspace is unlocked (e.g. maker verified) */
  locked?: boolean;
}

export function WorkspaceShell({
  role,
  title,
  subtitle,
  nav,
  children,
}: {
  role: Role;
  title: string;
  subtitle?: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <RequireAuth roles={[role]}>
      <Inner title={title} subtitle={subtitle} nav={nav}>
        {children}
      </Inner>
    </RequireAuth>
  );
}

function Inner({ title, subtitle, nav, children }: { title: string; subtitle?: string; nav: NavItem[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const { mode } = useApp();
  const root = nav[0]?.href;
  const active = (href: string) => (href === root ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const items = nav.filter((n) => !n.locked);
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:flex lg:gap-8 lg:px-8">
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-24 py-10">
          <p className="eyebrow text-terracotta">{title}</p>
          {subtitle && <p className="mt-1 truncate font-display text-xl text-forest">{subtitle}</p>}
          {mode === "demo" && <DemoTag className="mt-2" />}
          <nav className="mt-6 flex flex-col gap-0.5" aria-label={`${title} navigation`}>
            {items.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[6px] px-3 py-2.5 text-[0.92rem] transition-colors",
                  active(n.href) ? "bg-forest text-ivory" : "text-charcoal hover:bg-forest/[0.05]",
                )}
              >
                <n.icon className={cn("h-4 w-4", active(n.href) ? "text-gold" : "text-muted")} aria-hidden />
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>
      <div className="sticky top-[69px] z-20 -mx-4 border-b border-line bg-ivory/95 px-4 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
        <nav className="flex gap-1 overflow-x-auto py-2" aria-label={`${title} navigation`}>
          {items.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
                active(n.href) ? "bg-forest text-ivory" : "text-charcoal hover:bg-forest/[0.05]",
              )}
            >
              <n.icon className="h-3.5 w-3.5" aria-hidden />
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="min-w-0 flex-1 py-8 lg:py-10">{children}</div>
    </div>
  );
}
