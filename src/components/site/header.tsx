"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Heart, LogOut, Menu, Package, Search, ShoppingBag, User, LayoutDashboard } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { cartCount, useCart } from "@/lib/store/cart";
import { useData } from "@/lib/hooks/use-data";
import { useWishlist } from "@/lib/hooks/use-wishlist";
import { cn, formatDate } from "@/lib/utils";
import { Container } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Logo } from "./logo";
import { SearchDialog } from "./search-dialog";
import { useMounted } from "@/lib/hooks/use-mounted";

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/makers", label: "Discover Makers" },
  { href: "/story", label: "Our Story" },
  { href: "/become-a-maker", label: "Become a Maker" },
  { href: "/join-freelancer", label: "Join as a Freelancer" },
];

export const dashboardFor = { customer: "/account", maker: "/maker", freelancer: "/freelancer", admin: "/admin" } as const;

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, signOut } = useApp();
  const lines = useCart((s) => s.lines);
  const setCartOpen = useCart((s) => s.setOpen);
  const mounted = useMounted();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { ids: wish } = useWishlist();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the mobile menu when the route changes (adjusting state during render).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
  }

  const count = mounted ? cartCount(lines) : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-ivory/90 backdrop-blur-md">
      <Container className="flex h-[68px] items-center gap-2 sm:gap-4">
        <button className="-ml-2 rounded-md p-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/" className="shrink-0" aria-label="Swakriti home">
          <Logo compact />
        </Link>

        <nav className="ml-4 hidden items-center gap-5 lg:flex xl:ml-8 xl:gap-7" aria-label="Main">
          {navLinks.slice(1).map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                i > 2 && "hidden 2xl:inline",
                "relative whitespace-nowrap text-[0.86rem] font-medium text-charcoal/80 transition-colors hover:text-forest",
                pathname.startsWith(l.href) && "text-forest after:absolute after:-bottom-[23px] after:left-0 after:h-[2px] after:w-full after:bg-terracotta",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center sm:gap-1">
          <button
            onClick={() => setSearchOpen(true)}
            className="hidden h-10 items-center gap-2 rounded-full border border-line bg-white/70 pl-3.5 pr-2 text-sm text-muted transition-colors hover:border-forest/30 md:flex"
            aria-label="Search products and makers"
          >
            <Search className="h-4 w-4" />
            <span className="w-20 text-left xl:w-28">Search</span>
            <kbd className="rounded border border-line px-1.5 text-[0.65rem]">⌘K</kbd>
          </button>
          <IconButton className="md:hidden" label="Search" onClick={() => setSearchOpen(true)}>
            <Search className="h-5 w-5" />
          </IconButton>
          <IconButton label="Wishlist" onClick={() => router.push(user ? "/account/wishlist" : "/login?next=/account/wishlist")} badge={mounted ? wish.length : 0} className="hidden sm:inline-flex">
            <Heart className="h-5 w-5" />
          </IconButton>
          {user && <NotificationBell />}
          <IconButton label={`Cart, ${count} items`} onClick={() => setCartOpen(true)} badge={count}>
            <ShoppingBag className="h-5 w-5" />
          </IconButton>
          {ready && (user ? <AccountMenu onSignOut={async () => { await signOut(); router.push("/"); }} /> : (
            <Link href="/login" className="ml-1 inline-flex h-10 items-center whitespace-nowrap rounded-[6px] bg-forest px-3 text-sm font-medium text-ivory hover:bg-forest-700 sm:ml-2 sm:px-4">
              <span className="sm:hidden">Login</span><span className="hidden sm:inline">Login / Sign Up</span>
            </Link>
          ))}
        </div>
      </Container>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

      <Dialog open={mobileOpen} onClose={() => setMobileOpen(false)} title="Menu" side="left">
        <nav className="flex flex-col px-3 py-4" aria-label="Mobile">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className={cn("rounded-md px-3 py-3 text-[1.02rem]", pathname === l.href ? "bg-sage text-forest" : "hover:bg-forest/5")}>
              {l.label}
            </Link>
          ))}
          <div className="my-3 border-t border-line" />
          {user ? (
            <>
              <Link href={dashboardFor[user.role]} className="rounded-md px-3 py-3 hover:bg-forest/5">My account</Link>
              <Link href="/account/orders" className="rounded-md px-3 py-3 hover:bg-forest/5">My orders</Link>
              <Link href="/account/wishlist" className="rounded-md px-3 py-3 hover:bg-forest/5">Wishlist</Link>
              <button onClick={async () => { await signOut(); router.push("/"); }} className="rounded-md px-3 py-3 text-left text-terracotta hover:bg-forest/5">
                Log out
              </button>
            </>
          ) : (
            <Link href="/login" className="mx-3 mt-2 rounded-[6px] bg-forest py-3 text-center font-medium text-ivory">
              Login / Sign Up
            </Link>
          )}
          <Link href="/demo" className="mx-3 mt-3 rounded-[6px] border border-gold/60 py-3 text-center text-sm font-medium text-[#7d6230]">
            Explore Demo
          </Link>
        </nav>
      </Dialog>
    </header>
  );
}

function IconButton({
  label,
  onClick,
  badge,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  badge?: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button onClick={onClick} aria-label={label} className={cn("relative inline-flex h-10 w-10 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-forest/[0.06]", className)}>
      {children}
      {!!badge && (
        <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-terracotta px-1 text-[0.65rem] font-semibold text-ivory">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}

function useClickOutside(ref: React.RefObject<HTMLElement | null>, cb: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && cb();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, cb]);
}

function NotificationBell() {
  const { user, repo } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));
  const { data } = useData((r) => r.listNotifications(user!.id), [user?.id]);
  const items = data ?? [];
  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="relative" ref={ref}>
      <IconButton label={`Notifications, ${unread} unread`} onClick={() => setOpen((o) => !o)} badge={unread}>
        <Bell className="h-5 w-5" />
      </IconButton>
      {open && (
        <div className="absolute right-0 top-12 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-medium">Notifications</p>
            {unread > 0 && (
              <button className="text-xs font-medium text-forest hover:underline" onClick={() => repo.markNotificationsRead(user!.id)}>
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-[360px] overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">You&apos;re all caught up.</li>}
            {items.map((n) => (
              <li key={n.id} className={cn("border-b border-line/70 last:border-0", !n.read && "bg-sage/40")}>
                <Link href={n.href ?? "#"} onClick={() => setOpen(false)} className="block px-4 py-3 hover:bg-forest/[0.03]">
                  <p className="text-sm font-medium text-charcoal">{n.title}</p>
                  {n.body && <p className="mt-0.5 text-[0.8rem] text-muted">{n.body}</p>}
                  <p className="mt-1 text-[0.7rem] text-muted/80">{formatDate(n.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ onSignOut }: { onSignOut: () => void }) {
  const { user, mode } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));
  if (!user) return null;
  const initials = user.fullName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className="relative ml-1" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 rounded-full p-1 pr-2 hover:bg-forest/[0.06]" aria-label="Account menu" aria-expanded={open}>
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-xs font-semibold text-ivory">{initials || "S"}</span>
        )}
        <ChevronDown className="hidden h-4 w-4 text-muted sm:block" />
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-64 overflow-hidden rounded-lg border border-line bg-white py-1.5 shadow-xl" onClick={() => setOpen(false)}>
          <div className="border-b border-line px-4 pb-3 pt-2">
            <p className="truncate text-sm font-medium">{user.fullName}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            <p className="mt-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-terracotta">
              {user.role}
              {mode === "demo" && " · demo"}
            </p>
          </div>
          {user.role !== "customer" && <MenuLink href={dashboardFor[user.role]} icon={<LayoutDashboard className="h-4 w-4" />}>Dashboard</MenuLink>}
          <MenuLink href="/account" icon={<User className="h-4 w-4" />}>My account</MenuLink>
          <MenuLink href="/account/orders" icon={<Package className="h-4 w-4" />}>My orders</MenuLink>
          <MenuLink href="/account/wishlist" icon={<Heart className="h-4 w-4" />}>Wishlist</MenuLink>
          <button onClick={onSignOut} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-terracotta hover:bg-forest/[0.04]">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal hover:bg-forest/[0.04]">
      <span className="text-muted">{icon}</span>
      {children}
    </Link>
  );
}
