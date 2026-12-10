"use client";

import { GraduationCap } from "lucide-react";
import { useFreelancerCtx } from "@/components/workspace/freelancer-context";
import { PageHeader } from "@/components/workspace/ui";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { TalentEditor } from "@/components/talent/talent-editor";

export default function FreelancerSkillsPage() {
  const { me, loading } = useFreelancerCtx();
  if (loading) return <Skeleton className="h-[480px] w-full" />;
  if (!me) {
    return (
      <EmptyState
        icon={<GraduationCap className="h-8 w-8" />}
        title="Apply first"
        description="Send your application, then build your skills profile from your resume and documents."
        action={<ButtonLink href="/freelancer/onboarding">Apply now</ButtonLink>}
      />
    );
  }
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Skills profile"
        title="Show what you're good at"
        description="Upload your resume, DigiLocker results and certificates, and add your links. We read them and suggest tags for your skills, domains, education, languages and achievements. You check them, and we use them to match you with the right pod and tasks."
      />
      <TalentEditor />
    </div>
  );
}
