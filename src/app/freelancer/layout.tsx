"use client";

import { Activity, ClipboardList, FolderOpen, IndianRupee, LayoutDashboard, Sparkles, Store, UserRound, Users } from "lucide-react";
import { useMyFreelancer, usePodWorkspace } from "@/lib/hooks/use-workspace";
import { roleLabel } from "@/lib/workspace/labels";
import { WorkspaceShell, type NavItem } from "@/components/workspace/shell";
import { FreelancerProvider } from "@/components/workspace/freelancer-context";

export default function FreelancerLayout({ children }: { children: React.ReactNode }) {
  const { data: me, loading } = useMyFreelancer();
  const active = me?.status === "active";
  const { data: ws } = usePodWorkspace(active ? me.id : null);
  const locked = !active;
  const nav: NavItem[] = [
    { href: "/freelancer", label: "Overview", icon: LayoutDashboard },
    { href: "/freelancer/pod", label: "My Pod", icon: Users, locked },
    { href: "/freelancer/maker", label: "Assigned Maker", icon: Store, locked },
    { href: "/freelancer/tasks", label: "Tasks", icon: ClipboardList, locked },
    { href: "/freelancer/deliverables", label: "Deliverables", icon: FolderOpen, locked },
    { href: "/freelancer/earnings", label: "Earnings", icon: IndianRupee, locked },
    { href: "/freelancer/performance", label: "Performance", icon: Activity, locked },
    { href: "/freelancer/skills", label: "Skills profile", icon: Sparkles, locked: !me },
    { href: "/freelancer/profile", label: "Profile", icon: UserRound, locked: !me },
  ];
  return (
    <WorkspaceShell role="freelancer" title="Freelancer workspace" subtitle={me ? `${me.name.split(" ")[0]} · ${roleLabel[me.role]}` : undefined} nav={nav}>
      <FreelancerProvider value={{ me: me ?? null, loading, ws: ws ?? null }}>{children}</FreelancerProvider>
    </WorkspaceShell>
  );
}
