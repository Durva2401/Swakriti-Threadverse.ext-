"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Package, User } from "lucide-react";
import { RequireAuth } from "@/components/site/require-auth";
import { Container } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/account", label: "Overview", icon: User },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <RequireAuth>
      <Container className="py-12">
        <nav className="mb-10 flex gap-1 overflow-x-auto border-b border-line" aria-label="Account">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium",
                pathname === t.href ? "border-terracotta text-forest" : "border-transparent text-muted hover:text-charcoal",
              )}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </Link>
          ))}
        </nav>
        {children}
      </Container>
    </RequireAuth>
  );
}
