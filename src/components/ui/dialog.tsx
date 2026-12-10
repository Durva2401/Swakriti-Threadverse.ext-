"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  side,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  side?: "right" | "left";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => ref.current?.focus(), 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.div
            className="absolute inset-0 bg-charcoal/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            initial={side ? { x: side === "right" ? "100%" : "-100%" } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={side ? { x: 0 } : { opacity: 1, y: 0, scale: 1 }}
            exit={side ? { x: side === "right" ? "100%" : "-100%" } : { opacity: 0, y: 8 }}
            transition={{ type: "tween", duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
            className={cn(
              "absolute flex flex-col bg-ivory shadow-2xl outline-none",
              side === "right" && "inset-y-0 right-0 w-full max-w-md",
              side === "left" && "inset-y-0 left-0 w-full max-w-sm",
              !side && "left-1/2 top-1/2 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg",
              className,
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
              <div>
                <h2 className="font-display text-2xl text-forest">{title}</h2>
                {description && <p className="mt-1 text-sm text-muted">{description}</p>}
              </div>
              <button onClick={onClose} className="rounded-md p-1.5 text-muted hover:bg-forest/5 hover:text-charcoal" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "primary",
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: "primary" | "danger";
  loading?: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="px-6 py-5">
        <p className="text-sm leading-relaxed text-muted">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="h-10 rounded-[6px] px-4 text-sm font-medium text-charcoal hover:bg-forest/5">
            Keep it
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={cn(
              "h-10 rounded-[6px] px-4 text-sm font-medium text-ivory disabled:opacity-60",
              tone === "danger" ? "bg-terracotta hover:bg-terracotta-700" : "bg-forest hover:bg-forest-700",
            )}
          >
            {loading ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
