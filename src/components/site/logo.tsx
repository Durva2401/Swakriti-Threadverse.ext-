import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9", className)} aria-hidden>
      <circle cx="20" cy="20" r="19" fill="#173D32" />
      <circle cx="20" cy="20" r="15.5" fill="none" stroke="#C6A46A" strokeWidth="0.8" strokeDasharray="1.2 2.2" />
      {/* lotus formed from three hand-drawn petals */}
      <path d="M20 10 C24 15 24 21 20 27 C16 21 16 15 20 10 Z" fill="#F8F5EF" />
      <path d="M11 17 C16 17 19.5 21 20 27 C14.5 25.5 11.5 22 11 17 Z" fill="#C6A46A" />
      <path d="M29 17 C24 17 20.5 21 20 27 C25.5 25.5 28.5 22 29 17 Z" fill="#C6A46A" />
      <path d="M12 29.5 H28" stroke="#B85C38" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={cn("flex items-center", compact ? "gap-2 sm:gap-2.5" : "gap-2.5")}>
      <LogoMark className={compact ? "h-8 w-8 sm:h-9 sm:w-9" : undefined} />
      <span className="flex flex-col leading-none">
        <span className={cn("font-display font-semibold", compact ? "text-[1.35rem] sm:text-[1.6rem]" : "text-[1.6rem]", "tracking-tight", light ? "text-ivory" : "text-forest")}>Swakriti</span>
        <span className={cn("mt-0.5 text-[0.58rem] uppercase", compact && "hidden sm:block", "tracking-[0.28em]", light ? "text-gold" : "text-terracotta")}>Backing every maker</span>
      </span>
    </span>
  );
}
