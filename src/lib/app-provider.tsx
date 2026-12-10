"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Role } from "@/lib/types";
import type { DataMode, Repository } from "@/lib/data/repository";
import { DemoRepository, resetDemoData } from "@/lib/data/demo-repository";
import { SupabaseRepository } from "@/lib/data/supabase-repository";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import * as demoAuth from "@/lib/auth/demo-auth";
import { emitDataChange } from "@/lib/data/events";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  avatarUrl?: string | null;
  isDemo: boolean;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  role?: Exclude<Role, "admin">;
}

interface AppContextValue {
  ready: boolean;
  mode: DataMode;
  /** true when Supabase keys exist (even if the visitor is exploring the demo) */
  supabaseAvailable: boolean;
  repo: Repository;
  user: AuthUser | null;
  signIn(email: string, password: string): Promise<AuthUser>;
  signUp(input: SignUpInput): Promise<{ user: AuthUser | null; needsConfirmation: boolean }>;
  signInWithGoogle(next?: string): Promise<void>;
  signOut(): Promise<void>;
  enterDemo(role: Role): Promise<AuthUser>;
  exitDemo(): Promise<void>;
  resetDemo(): void;
  /** Turn a customer account into a maker or freelancer account (once). */
  chooseRole(role: "maker" | "freelancer"): Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const FORCE_DEMO_KEY = "swakriti:explore-demo";

function resolveMode(): DataMode {
  if (!supabaseConfigured || process.env.NEXT_PUBLIC_FORCE_DEMO === "true") return "demo";
  try {
    if (window.localStorage.getItem(FORCE_DEMO_KEY) === "1") return "demo";
  } catch {}
  return "supabase";
}

const demoRepo = new DemoRepository();
let supaRepo: SupabaseRepository | null = null;

async function loadSupabaseUser(): Promise<AuthUser | null> {
  const sb = getSupabase();
  const { data } = await sb.auth.getUser();
  const u = data.user;
  if (!u) return null;
  const { data: profile } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
  return {
    id: u.id,
    email: u.email ?? "",
    fullName: profile?.full_name || (u.user_metadata?.full_name as string) || u.email?.split("@")[0] || "",
    role: (profile?.role as Role) ?? "customer",
    avatarUrl: profile?.avatar_url ?? (u.user_metadata?.avatar_url as string | undefined) ?? null,
    isDemo: false,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<DataMode>("demo");
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    // Mode and session live in localStorage / Supabase, so they can only be read after mount.
    const m = resolveMode();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(m);
    if (m === "demo") {
      setUser(demoAuth.currentUser());
      setReady(true);
      return;
    }
    const sb = getSupabase();
    loadSupabaseUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setReady(true));
    const { data: sub } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setUser(null);
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") {
        loadSupabaseUser().then(setUser).catch(() => {});
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const repo: Repository = useMemo(() => {
    if (mode === "supabase") return (supaRepo ??= new SupabaseRepository());
    return demoRepo;
  }, [mode]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (mode === "demo") {
        const u = await demoAuth.signIn(email, password);
        setUser(u);
        emitDataChange();
        return u;
      }
      const { error } = await getSupabase().auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message === "Invalid login credentials" ? "That email and password don't match." : error.message);
      const u = await loadSupabaseUser();
      setUser(u);
      return u!;
    },
    [mode],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      if (mode === "demo") {
        const u = await demoAuth.signUp(input.fullName, input.email, input.password, input.role ?? "customer");
        setUser(u);
        emitDataChange();
        return { user: u, needsConfirmation: false };
      }
      const { data, error } = await getSupabase().auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          data: { full_name: input.fullName, role: input.role ?? "customer" },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw new Error(error.message);
      if (!data.session) return { user: null, needsConfirmation: true };
      const u = await loadSupabaseUser();
      setUser(u);
      return { user: u, needsConfirmation: false };
    },
    [mode],
  );

  const signInWithGoogle = useCallback(
    async (next = "/") => {
      if (mode === "demo") {
        throw new Error(
          supabaseConfigured
            ? "You're exploring the demo. Exit the demo to sign in with Google."
            : "Google sign-in turns on once Supabase keys are added. Use a demo account for now.",
        );
      }
      const { error } = await getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      if (error) throw new Error(error.message);
    },
    [mode],
  );

  const signOut = useCallback(async () => {
    if (mode === "demo") {
      demoAuth.signOut();
      setUser(null);
      emitDataChange();
      return;
    }
    await getSupabase().auth.signOut();
    setUser(null);
  }, [mode]);

  const enterDemo = useCallback(async (role: Role) => {
    try {
      if (supabaseConfigured) window.localStorage.setItem(FORCE_DEMO_KEY, "1");
    } catch {}
    if (supabaseConfigured && mode === "supabase") {
      // Keep the real session separate: signing into the demo never touches Supabase auth.
      setMode("demo");
    }
    const u = demoAuth.signInAs(role);
    setUser(u);
    emitDataChange();
    return u;
  }, [mode]);

  const exitDemo = useCallback(async () => {
    demoAuth.signOut();
    try {
      window.localStorage.removeItem(FORCE_DEMO_KEY);
    } catch {}
    const m = resolveMode();
    setMode(m);
    setUser(m === "supabase" ? await loadSupabaseUser().catch(() => null) : null);
    emitDataChange();
  }, []);

  const chooseRole = useCallback(
    async (role: "maker" | "freelancer") => {
      if (mode === "demo") {
        setUser(demoAuth.setRole(role));
        emitDataChange();
        return;
      }
      const { error } = await getSupabase().rpc("choose_account_role", { p_role: role });
      if (error) throw new Error(error.message);
      setUser(await loadSupabaseUser());
      emitDataChange();
    },
    [mode],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      mode,
      supabaseAvailable: supabaseConfigured,
      repo,
      user,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      enterDemo,
      exitDemo,
      resetDemo: resetDemoData,
      chooseRole,
    }),
    [ready, mode, repo, user, signIn, signUp, signInWithGoogle, signOut, enterDemo, exitDemo, chooseRole],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
