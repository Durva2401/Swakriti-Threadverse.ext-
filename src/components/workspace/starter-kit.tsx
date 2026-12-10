"use client";

import { useState } from "react";
import { Check, Rocket } from "lucide-react";
import { toast } from "sonner";
import type { StarterKit } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { cn, formatDate } from "@/lib/utils";
import { ProgressBar } from "./ui";

export const kitProgress = (kit?: StarterKit | null) =>
  kit ? Math.round((kit.items.filter((i) => i.completed).length / Math.max(1, kit.items.length)) * 100) : 0;

/** Visual 8-step launch tracker. Freelancers (and admins) can tick steps; makers see progress. */
export function StarterKitTracker({ kit, editable = false, compact = false }: { kit: StarterKit; editable?: boolean; compact?: boolean }) {
  const { repo } = useApp();
  const [busy, setBusy] = useState<number | null>(null);
  const pct = kitProgress(kit);
  const done = kit.items.filter((i) => i.completed).length;

  async function toggle(step: number, completed: boolean) {
    setBusy(step);
    try {
      await repo.setStarterKitItem(kit.id, step, completed);
      if (completed && step === 8) toast.success("Store published. Customers can now visit the shop.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the checklist");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {kit.status === "completed" ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-forest">
              <Rocket className="h-4 w-4 text-gold" /> Store launched
            </span>
          ) : (
            `${done} of ${kit.items.length} steps done`
          )}
        </p>
        <span className="font-display text-2xl text-forest">{pct}%</span>
      </div>
      <ProgressBar value={pct} className="mt-2" tone={pct === 100 ? "forest" : "gold"} />
      {!compact && (
        <ol className="mt-5 grid gap-2 sm:grid-cols-2">
          {kit.items.map((i) => (
            <li key={i.step}>
              <label
                className={cn(
                  "flex items-start gap-3 rounded-[6px] border px-3.5 py-3 text-sm transition-colors",
                  i.completed ? "border-forest/20 bg-sage/60" : "border-line bg-white",
                  editable && "cursor-pointer hover:border-forest/40",
                )}
              >
                {editable ? (
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-forest"
                    checked={i.completed}
                    disabled={busy !== null}
                    onChange={(e) => toggle(i.step, e.target.checked)}
                  />
                ) : (
                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[0.7rem]",
                      i.completed ? "border-forest bg-forest text-ivory" : "border-line text-muted",
                    )}
                    aria-hidden
                  >
                    {i.completed ? <Check className="h-3 w-3" /> : i.step}
                  </span>
                )}
                <span className="min-w-0">
                  <span className={cn("block", i.completed && "text-forest")}>
                    <span className="sr-only">Step {i.step}: </span>
                    {i.label}
                  </span>
                  {i.completed && i.completedAt && <span className="block text-xs text-muted">Done {formatDate(i.completedAt)}</span>}
                </span>
              </label>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
