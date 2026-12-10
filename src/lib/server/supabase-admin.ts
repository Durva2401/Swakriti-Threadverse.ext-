import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client. SERVER ONLY: used to mark payments as paid after the
 * Razorpay signature has been verified. Never import this from a client component.
 */
export function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set on the server");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
