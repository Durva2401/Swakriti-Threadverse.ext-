"use client";

import { cn, inr } from "@/lib/utils";
import { Badge } from "@/components/ui/misc";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2 text-terracotta">{eyebrow}</p>}
        <h1 className="font-display text-[2.2rem] leading-tight text-forest sm:text-[2.5rem]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "default" | "forest";
}) {
  return (
    <div className={cn("rounded-[6px] border p-5", tone === "forest" ? "border-forest bg-forest text-ivory" : "border-line bg-white")}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-sm", tone === "forest" ? "text-ivory/75" : "text-muted")}>{label}</p>
        {icon && <span className={tone === "forest" ? "text-gold" : "text-gold"}>{icon}</span>}
      </div>
      <p className={cn("mt-1.5 font-display text-[2rem] leading-tight", tone === "forest" ? "text-ivory" : "text-forest")}>{value}</p>
      {hint && <p className={cn("mt-1 text-xs", tone === "forest" ? "text-ivory/70" : "text-muted")}>{hint}</p>}
    </div>
  );
}

export function StatGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>{children}</div>;
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-[6px] border border-line bg-white", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-display text-xl text-forest">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function ProgressBar({ value, className, tone = "forest" }: { value: number; className?: string; tone?: "forest" | "gold" | "terracotta" }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-forest/[0.08]", className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", tone === "forest" ? "bg-forest" : tone === "gold" ? "bg-gold" : "bg-terracotta")}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-5 overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn("border-b border-line px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted", className)}>{children}</th>;
}

export function Td({ children, className, colSpan }: { children?: React.ReactNode; className?: string; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={cn("border-b border-line/70 px-5 py-3 align-middle", className)}>
      {children}
    </td>
  );
}

export function Money({ value, className }: { value: number; className?: string }) {
  return <span className={cn("tabular-nums", className)}>{inr(value)}</span>;
}

export function StatusPill<T extends string>({ value, labels, tones }: { value: T; labels: Record<T, string>; tones: Record<T, Parameters<typeof Badge>[0]["tone"]> }) {
  return <Badge tone={tones[value]}>{labels[value]}</Badge>;
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium",
            value === o.value ? "border-terracotta text-forest" : "border-transparent text-muted hover:text-charcoal",
          )}
        >
          {o.label}
          {o.count != null && <span className="rounded-full bg-forest/[0.07] px-1.5 text-xs tabular-nums">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SimulatedNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[6px] border border-dashed border-gold/60 bg-gold/[0.06] px-4 py-3 text-xs leading-relaxed text-[#6d5428]">{children}</p>
  );
}

export function PersonChip({ initials, tone = "#173d32", name, sub }: { initials: string; tone?: string; name: string; sub?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm text-ivory" style={{ background: tone }} aria-hidden>
        {initials}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-medium">{name}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
    </span>
  );
}

/** Splits "one per line" textarea input into a clean list. */
export const lines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
