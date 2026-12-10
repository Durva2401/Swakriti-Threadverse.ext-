import { NextResponse } from "next/server";
import { aiConfig } from "@/lib/server/talent-extract";

/** Reports which keys the server can see (true/false only, never the values). */
export async function GET() {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "";
  return NextResponse.json({
    supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabaseAnonKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    supabaseServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    razorpayKeyId: Boolean(keyId),
    razorpayTestMode: keyId.startsWith("rzp_test_"),
    razorpaySecret: Boolean(process.env.RAZORPAY_KEY_SECRET),
    ai: (() => {
      const c = aiConfig();
      return { provider: c.provider, model: c.model, keyVar: c.keyVar, keyPresent: c.keyPresent };
    })(),
  });
}
