"use client";

import { BarChart3, ClipboardList, IndianRupee, LayoutDashboard, Package, Settings, ShoppingBag, Store, UserRound, Users } from "lucide-react";
import { useMyMaker } from "@/lib/hooks/use-workspace";
import { WorkspaceShell, type NavItem } from "@/components/workspace/shell";
import { MakerProvider } from "@/components/workspace/maker-context";

export default function MakerLayout({ children }: { children: React.ReactNode }) {
  const { data: maker, loading } = useMyMaker();
  const locked = maker?.verificationStatus !== "approved";
  const nav: NavItem[] = [
    { href: "/maker", label: "Overview", icon: LayoutDashboard },
    { href: "/maker/shop", label: "My Shop", icon: Store, locked },
    { href: "/maker/products", label: "Products", icon: Package, locked },
    { href: "/maker/orders", label: "Orders", icon: ShoppingBag, locked },
    { href: "/maker/pod", label: "My Pod", icon: Users, locked },
    { href: "/maker/tasks", label: "Tasks", icon: ClipboardList, locked },
    { href: "/maker/earnings", label: "Earnings", icon: IndianRupee, locked },
    { href: "/maker/analytics", label: "Analytics", icon: BarChart3, locked },
    { href: "/maker/profile", label: "Profile", icon: UserRound, locked: !maker },
    { href: "/maker/settings", label: "Settings", icon: Settings },
  ];
  return (
    <WorkspaceShell role="maker" title="Maker studio" subtitle={maker?.businessName ?? maker?.name} nav={nav}>
      <MakerProvider value={{ maker: maker ?? null, loading }}>{children}</MakerProvider>
    </WorkspaceShell>
  );
}
