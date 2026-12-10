"use client";

import { createContext, useContext } from "react";
import { GraduationCap } from "lucide-react";
import type { Category, FreelancerProfile, Maker, Pod, Task } from "@/lib/types";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

export interface PodWorkspace {
  pods: Pod[];
  freelancers: FreelancerProfile[];
  makers: Maker[];
  tasks: Task[];
  categories: Category[];
}

interface Ctx {
  me: FreelancerProfile | null;
  loading: boolean;
  ws: PodWorkspace | null;
}
const FlCtx = createContext<Ctx>({ me: null, loading: true, ws: null });
export const FreelancerProvider = FlCtx.Provider;
export const useFreelancerCtx = () => useContext(FlCtx);

/** Children render only for an active freelancer with their pod workspace loaded. */
export function ActiveOnly({ children }: { children: (me: FreelancerProfile, ws: PodWorkspace) => React.ReactNode }) {
  const { me, loading, ws } = useFreelancerCtx();
  if (loading || (me?.status === "active" && !ws)) return <Skeleton className="h-80 w-full" />;
  if (!me || me.status !== "active") {
    return (
      <EmptyState
        icon={<GraduationCap className="h-8 w-8" />}
        title={!me ? "Join the Swakriti talent network" : me.status === "applied" ? "Your application is being reviewed" : me.status === "onboarding" ? "Finish onboarding to unlock your workspace" : "Your profile is inactive"}
        description="Your pod, maker and task board open once you're an active freelancer."
        action={<ButtonLink href="/freelancer/onboarding">{!me ? "Apply now" : "View status"}</ButtonLink>}
      />
    );
  }
  return <>{children(me, ws!)}</>;
}
