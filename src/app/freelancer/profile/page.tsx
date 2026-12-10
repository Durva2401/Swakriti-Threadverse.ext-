"use client";

import { useFreelancerCtx } from "@/components/workspace/freelancer-context";
import { freelancerStatusLabel } from "@/lib/workspace/labels";
import { Badge, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/ui";
import { FreelancerForm } from "@/components/workspace/freelancer-form";

export default function FreelancerProfilePage() {
  const { me, loading } = useFreelancerCtx();
  if (loading) return <Skeleton className="h-[480px] w-full" />;
  if (!me) return <ButtonLink href="/freelancer/onboarding">Apply to join</ButtonLink>;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Profile" title={me.name} description={me.college} action={<Badge tone={me.status === "active" ? "forest" : "gold"}>{freelancerStatusLabel[me.status]}</Badge>} />
      <FreelancerForm me={me} submitLabel="Save profile" />
    </div>
  );
}
