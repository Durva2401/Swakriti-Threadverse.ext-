"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { useApp } from "@/lib/app-provider";

export function DemoBanner() {
  const { ready, mode, supabaseAvailable, exitDemo, resetDemo, user } = useApp();
  const router = useRouter();
  if (!ready || mode !== "demo") return null;
  return (
    <div className="bg-[#efe3c8] text-[0.78rem] text-[#5f4a22]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-1.5 text-center">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <FlaskConical className="h-3.5 w-3.5" />
          Demo mode: sample data and simulated payments, saved only in this browser.
        </span>
        <span className="flex items-center gap-3">
          {user ? (
            <span>Signed in as <b>{user.fullName}</b> ({user.role})</span>
          ) : (
            <Link href="/login" className="font-semibold underline underline-offset-2">Log in</Link>
          )}
          <Link href="/demo" className="underline underline-offset-2">Switch role</Link>
          <Link href="/setup" className="underline underline-offset-2">Setup check</Link>
          <button onClick={resetDemo} className="underline underline-offset-2">Reset demo data</button>
          {supabaseAvailable && (
            <button
              onClick={async () => {
                await exitDemo();
                router.push("/");
              }}
              className="font-semibold underline underline-offset-2"
            >
              Exit demo
            </button>
          )}
        </span>
      </div>
    </div>
  );
}
