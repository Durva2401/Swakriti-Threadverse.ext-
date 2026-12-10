"use client";

import { BadgeCheck, Sparkles, ClipboardList, Flag, GraduationCap, IndianRupee, LayoutDashboard, Package, Rocket, ShoppingBag, Users } from "lucide-react";
import { WorkspaceShell, type NavItem } from "@/components/workspace/shell";

const nav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/makers", label: "Maker verification", icon: BadgeCheck },
  { href: "/admin/freelancers", label: "Freelancers", icon: GraduationCap },
  { href: "/admin/talent", label: "Talent tags & matching", icon: Sparkles },
  { href: "/admin/pods", label: "Pods", icon: Users },
  { href: "/admin/products", label: "Product moderation", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/payouts", label: "Payments & payouts", icon: IndianRupee },
  { href: "/admin/tasks", label: "Tasks", icon: ClipboardList },
  { href: "/admin/starter-kits", label: "Store launches", icon: Rocket },
  { href: "/admin/pilot", label: "Pilot tracker", icon: Flag },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceShell role="admin" title="Swakriti admin" subtitle="Operations" nav={nav}>
      {children}
    </WorkspaceShell>
  );
}
