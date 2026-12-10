"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GraduationCap, Hammer, Lock } from "lucide-react";
import { toast } from "sonner";
import type { Role } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { Container, EmptyState, Skeleton } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";

/**
 * Client-side route guard for UX. Real protection is enforced by Supabase Row
 * Level Security: a user without the right role gets no rows back.
 */
export function RequireAuth({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { ready, user } = useApp();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [ready, user, router, pathname]);

  if (!ready || !user) {
    return (
      <Container className="py-16">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-6 h-64 w-full" />
      </Container>
    );
  }
  if (roles && !roles.includes(user.role) && user.role === "customer" && (roles.includes("maker") || roles.includes("freelancer"))) {
    return <ChooseRole role={roles.includes("maker") ? "maker" : "freelancer"} />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <Container className="py-20">
        <EmptyState
          icon={<Lock className="h-8 w-8" />}
          title="This area isn't available to your account"
          description={`It's for ${roles.join(" or ")} accounts. You're signed in as a ${user.role}.`}
          action={<ButtonLink href="/">Go to the homepage</ButtonLink>}
        />
      </Container>
    );
  }
  return <>{children}</>;
}

/** A customer (e.g. a Google sign-up) can turn their account into a maker or freelancer account. */
function ChooseRole({ role }: { role: "maker" | "freelancer" }) {
  const { chooseRole } = useApp();
  const [busy, setBusy] = useState(false);
  const maker = role === "maker";
  async function go() {
    setBusy(true);
    try {
      await chooseRole(role);
      toast.success(maker ? "Your account is now a maker account" : "Your account is now a freelancer account");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't switch your account");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Container className="py-20">
      <EmptyState
        icon={maker ? <Hammer className="h-8 w-8" /> : <GraduationCap className="h-8 w-8" />}
        title={maker ? "Sell your craft on Swakriti" : "Join a Swakriti pod"}
        description={
          maker
            ? "Your account is set up for shopping. Switch it to a maker account to apply for verification and open your shop. You can still buy from other makers."
            : "Your account is set up for shopping. Switch it to a freelancer account to apply to the talent network."
        }
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={go} loading={busy}>{maker ? "Switch to a maker account" : "Switch to a freelancer account"}</Button>
            <ButtonLink href="/" variant="ghost">Not now</ButtonLink>
          </div>
        }
      />
    </Container>
  );
}
