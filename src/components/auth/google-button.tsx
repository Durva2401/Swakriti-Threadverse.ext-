"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import { GoogleIcon } from "./auth-shell";

export function GoogleButton({ next = "/", label = "Continue with Google" }: { next?: string; label?: string }) {
  const { signInWithGoogle, mode, supabaseAvailable } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await signInWithGoogle(next);
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Google sign-in failed");
            setBusy(false);
          }
        }}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-[6px] border border-line bg-white text-sm font-medium text-charcoal transition-colors hover:border-forest/40 hover:bg-white disabled:opacity-60"
      >
        <GoogleIcon /> {busy ? "Redirecting to Google…" : label}
      </button>
      {mode === "demo" && (
        <p className="mt-2 text-center text-xs text-muted">
          {supabaseAvailable ? "Exit demo mode to use Google sign-in." : "Google sign-in is available once Supabase is connected."}
        </p>
      )}
    </div>
  );
}
