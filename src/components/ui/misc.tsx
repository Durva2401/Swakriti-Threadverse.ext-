import { BadgeCheck, Star } from "lucide-react";
import { cn, inr } from "@/lib/utils";

export function Container({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8", className)} {...props} />;
}

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "forest" | "terracotta" | "gold" | "sage" | "muted";
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: "bg-white/80 text-charcoal border-line",
    forest: "bg-forest text-ivory border-forest",
    terracotta: "bg-terracotta/10 text-terracotta-700 border-terracotta/20",
    gold: "bg-gold/15 text-[#7d6230] border-gold/30",
    sage: "bg-sage text-forest border-[#d3dcc7]",
    muted: "bg-black/[0.04] text-muted border-transparent",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.72rem] font-medium tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function VerifiedBadge({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 text-[0.72rem] font-semibold tracking-wide text-forest", className)}
      title="Identity, workshop and craft verified by Swakriti"
    >
      <BadgeCheck className="h-4 w-4 fill-gold/30 text-forest" aria-hidden />
      {compact ? "Verified" : "Verified Maker"}
    </span>
  );
}

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={i <= Math.round(value) ? "fill-gold text-gold" : "fill-transparent text-line"}
          aria-hidden
        />
      ))}
    </span>
  );
}

export function Price({ value, compareAt, className }: { value: number; compareAt?: number | null; className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span className="font-semibold text-charcoal">{inr(value)}</span>
      {compareAt && compareAt > value && <span className="text-sm text-muted line-through">{inr(compareAt)}</span>}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-forest/[0.07]", className)} />;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  action,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-4",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn(align === "center" && "max-w-2xl")}>
        {eyebrow && <p className="eyebrow mb-3 text-terracotta">{eyebrow}</p>}
        <h2 className="font-display text-[2.1rem] leading-[1.08] text-forest sm:text-[2.6rem]">{title}</h2>
        {description && <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-lg border border-dashed border-line bg-white/50 px-6 py-16 text-center", className)}>
      {icon && <div className="mb-4 text-gold">{icon}</div>}
      <h3 className="font-display text-2xl text-forest">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-terracotta/30 bg-terracotta/5 px-5 py-4 text-sm text-terracotta-700">
      <p className="font-medium">Something went wrong.</p>
      <p className="mt-1 opacity-90">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 font-medium underline underline-offset-4">
          Try again
        </button>
      )}
    </div>
  );
}

export function DemoTag({ className, children = "Demo data" }: { className?: string; children?: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border border-dashed border-gold/60 bg-gold/10 px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[#7d6230]", className)}>
      {children}
    </span>
  );
}

export function Avatar({ initials, tone, size = 48, className }: { initials: string; tone: string; size?: number; className?: string }) {
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center rounded-full font-display text-ivory", className)}
      style={{ width: size, height: size, background: tone, fontSize: size * 0.38 }}
      aria-hidden
    >
      <span className="absolute inset-[3px] rounded-full border border-ivory/40" />
      {initials}
    </span>
  );
}
