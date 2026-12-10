"use client";

import { BadgeCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TalentTag } from "@/lib/talent/types";
import { confidenceLabel } from "@/lib/talent/tags";

export function TagChip({ tag, onRemove, onClick, className }: { tag: TalentTag; onRemove?: () => void; onClick?: () => void; className?: string }) {
  const c = tag.confidence;
  const tone = c >= 0.8 ? "border-forest/30 bg-forest/[0.06] text-forest" : c >= 0.6 ? "border-gold/40 bg-gold/10 text-[#7d6230]" : "border-line bg-black/[0.03] text-charcoal";
  return (
    <span
      title={[`${confidenceLabel(c)} confidence (${Math.round(c * 100)}%)`, tag.source === "self" ? "Added by the person" : tag.source === "rules" ? "Keyword match" : "AI parser", tag.evidence].filter(Boolean).join(" · ")}
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", tone, onClick && "cursor-pointer", className)}
      onClick={onClick}
    >
      {tag.adminVerified && <BadgeCheck className="h-3.5 w-3.5 text-forest" aria-label="Verified by Swakriti" />}
      {tag.label}
      <span className="tabular-nums opacity-60">{Math.round(c * 100)}%</span>
      {onRemove && (
        <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(); }} aria-label={`Remove ${tag.label}`} className="-mr-1 rounded-full p-0.5 hover:bg-black/10">
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
