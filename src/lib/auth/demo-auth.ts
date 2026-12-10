"use client";

/**
 * MOCK AUTHENTICATION FOR LOCAL DEMO MODE ONLY.
 * Accounts live in this browser's localStorage. This is not secure and is
 * never used when Supabase auth is active.
 */
import type { Role } from "@/lib/types";
import type { AuthUser } from "@/lib/app-provider";
import { DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_ID } from "@/lib/seed";
import { uid } from "@/lib/utils";

const KEY = "swakriti:demo-auth:v1";
export const DEMO_PASSWORD = "demo1234";

interface StoredUser extends AuthUser {
  passwordHash: string;
}

interface Store {
  users: StoredUser[];
  sessionUserId: string | null;
}

// Simple non-cryptographic hash. Fine for a local mock, never for production.
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return (h >>> 0).toString(16);
}

export const demoAccounts: (AuthUser & { title: string; description: string; landing: string })[] = [
  {
    id: DEMO_CUSTOMER_ID,
    email: DEMO_CUSTOMER_EMAIL,
    fullName: "Aarav Shah",
    role: "customer",
    isDemo: true,
    title: "Customer",
    description: "Shop, check out, track orders, keep a wishlist and leave reviews.",
    landing: "/account",
  },
  {
    id: "demo_maker",
    email: "nisha.demo@swakriti.in",
    fullName: "Nisha Patel",
    role: "maker",
    isDemo: true,
    title: "Maker",
    description: "Aangan Studio, Vadodara. Shop, products, orders, pod and earnings.",
    landing: "/maker",
  },
  {
    id: "demo_freelancer",
    email: "riya.demo@swakriti.in",
    fullName: "Riya Shah",
    role: "freelancer",
    isDemo: true,
    title: "Freelancer",
    description: "Store & Operations Manager in Pod Neel. Tasks, deliverables, earnings.",
    landing: "/freelancer",
  },
  {
    id: "demo_admin",
    email: "admin.demo@swakriti.in",
    fullName: "Swakriti Admin",
    role: "admin",
    isDemo: true,
    title: "Admin",
    description: "Verification queue, pods, orders, payouts and pilot progress.",
    landing: "/admin",
  },
];

function toStored(a: (typeof demoAccounts)[number]): StoredUser {
  return { id: a.id, email: a.email, fullName: a.fullName, role: a.role, isDemo: true, passwordHash: hash(DEMO_PASSWORD) };
}

function load(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    users: demoAccounts.map(toStored),
    sessionUserId: null,
  };
}

function save(s: Store) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

const strip = (u: StoredUser): AuthUser => ({ id: u.id, email: u.email, fullName: u.fullName, role: u.role, avatarUrl: u.avatarUrl, isDemo: u.isDemo });

export function currentUser(): AuthUser | null {
  const s = load();
  const u = s.users.find((x) => x.id === s.sessionUserId);
  return u ? strip(u) : null;
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const s = load();
  const u = s.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u || u.passwordHash !== hash(password)) throw new Error("That email and password don't match.");
  save({ ...s, sessionUserId: u.id });
  return strip(u);
}

export async function signUp(fullName: string, email: string, password: string, role: Exclude<Role, "admin"> = "customer"): Promise<AuthUser> {
  const s = load();
  if (s.users.some((x) => x.email.toLowerCase() === email.trim().toLowerCase())) {
    throw new Error("An account with this email already exists. Try logging in.");
  }
  const u: StoredUser = {
    id: uid("user"),
    email: email.trim(),
    fullName: fullName.trim(),
    role,
    isDemo: true,
    passwordHash: hash(password),
  };
  save({ users: [...s.users, u], sessionUserId: u.id });
  return strip(u);
}

export function signInAs(role: Role): AuthUser {
  const s = load();
  const acct = demoAccounts.find((a) => a.role === role)!;
  let u = s.users.find((x) => x.id === acct.id);
  if (!u) {
    u = toStored(acct);
    s.users.push(u);
  }
  save({ ...s, sessionUserId: u.id });
  return strip(u);
}

export function signOut() {
  const s = load();
  save({ ...s, sessionUserId: null });
}

export function setRole(role: Exclude<Role, "admin">): AuthUser | null {
  const s = load();
  const u = s.users.find((x) => x.id === s.sessionUserId);
  if (!u) return null;
  if (u.role !== "customer") throw new Error("Your account already has a role.");
  u.role = role;
  save(s);
  return strip(u);
}
