"use client";

import { ArrowRight } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import { ButtonLink } from "@/components/ui/button";

/** "Apply online" box for the maker and freelancer landing pages. */
export function ApplyCta({ role }: { role: "maker" | "freelancer" }) {
  const { user } = useApp();
  const target = role === "maker" ? "/maker/onboarding" : "/freelancer/onboarding";
  const href = user ? target : `/signup?role=${role}&next=${encodeURIComponent(target)}`;
  return (
    <div className="flex flex-col gap-4 rounded-[6px] border border-forest bg-forest p-6 text-ivory sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-display text-2xl">{role === "maker" ? "Apply online in five steps" : "Apply online in five minutes"}</p>
        <p className="mt-1 text-sm text-ivory/75">
          {role === "maker"
            ? "Create a maker account, tell us your story and upload verification documents. Save and come back any time."
            : "Create a freelancer account, pick your role and skills, and we'll review it this week."}
        </p>
      </div>
      <ButtonLink href={href} variant="terracotta" className="shrink-0">
        {user ? "Continue" : "Start application"} <ArrowRight className="h-4 w-4" />
      </ButtonLink>
    </div>
  );
}
