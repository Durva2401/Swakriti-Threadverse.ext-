"use client";

import { createContext, useContext } from "react";
import { ShieldCheck } from "lucide-react";
import type { MakerWithPrivate } from "@/lib/types";
import { verificationLabel } from "@/lib/workspace/labels";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

interface Ctx {
  maker: MakerWithPrivate | null;
  loading: boolean;
}
const MakerCtx = createContext<Ctx>({ maker: null, loading: true });
export const MakerProvider = MakerCtx.Provider;
export const useMakerCtx = () => useContext(MakerCtx);

/** Renders children only for a verified maker; otherwise explains what's next. */
export function VerifiedOnly({ children }: { children: (maker: MakerWithPrivate) => React.ReactNode }) {
  const { maker, loading } = useMakerCtx();
  if (loading) return <Skeleton className="h-80 w-full" />;
  if (!maker) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-8 w-8" />}
        title="Start your maker application"
        description="Tell us about your craft and share verification documents. Once approved you get the Verified Maker badge, a starter kit and your own pod."
        action={<ButtonLink href="/maker/onboarding">Start application</ButtonLink>}
      />
    );
  }
  if (maker.verificationStatus !== "approved") {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-8 w-8" />}
        title="This opens once you're verified"
        description={`Your application is: ${verificationLabel[maker.verificationStatus]}. Only verified makers can publish products and work with a pod.`}
        action={<ButtonLink href="/maker/onboarding">View application</ButtonLink>}
      />
    );
  }
  return <>{children(maker)}</>;
}
