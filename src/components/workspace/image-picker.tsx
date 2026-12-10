"use client";

import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import type { UploadKind } from "@/lib/data/repository";
import { cn } from "@/lib/utils";

/** Upload one or more images. Shows previews; the first image is the cover. */
export function ImagePicker({
  value,
  onChange,
  kind,
  max = 5,
  aspect = "aspect-square",
  label = "Add image",
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  kind: Exclude<UploadKind, "document" | "deliverable">;
  max?: number;
  aspect?: string;
  label?: string;
}) {
  const { repo, user } = useApp();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function add(files: FileList | null) {
    if (!files?.length || !user) return;
    setBusy(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, max - value.length)) {
        const up = await repo.uploadFile(user.id, kind, f);
        if (up.url) urls.push(up.url);
      }
      onChange([...value, ...urls]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("grid gap-3", max > 1 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-1")}>
      {value.map((url, i) => (
        <div key={url.slice(-40) + i} className={cn("group relative overflow-hidden rounded-[6px] border border-line bg-sage/40", aspect)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="h-full w-full object-cover" />
          {i === 0 && max > 1 && <span className="absolute left-1.5 top-1.5 rounded bg-forest px-1.5 text-[0.65rem] text-ivory">Cover</span>}
          <button
            type="button"
            onClick={() => onChange(value.filter((_, j) => j !== i))}
            className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-charcoal shadow hover:bg-white"
            aria-label="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {value.length < max && (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className={cn(
            "flex flex-col items-center justify-center gap-1.5 rounded-[6px] border border-dashed border-forest/30 bg-white text-xs text-muted hover:border-forest hover:text-forest disabled:opacity-60",
            aspect,
          )}
        >
          <ImagePlus className="h-5 w-5" />
          {busy ? "Uploading…" : label}
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" multiple={max > 1} className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
    </div>
  );
}
