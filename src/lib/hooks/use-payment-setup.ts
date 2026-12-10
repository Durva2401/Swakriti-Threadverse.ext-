"use client";

import { useEffect, useState } from "react";

export interface PaymentSetup {
  loaded: boolean;
  razorpayKeyId: boolean;
  razorpaySecret: boolean;
  razorpayTestMode: boolean;
  supabaseServiceRole: boolean;
}

/**
 * Asks the server which Razorpay keys it can see (yes/no only). Reading them at runtime
 * means the checkout never depends on a stale build or a dev-server cache.
 */
export function usePaymentSetup(): PaymentSetup {
  const [s, setS] = useState<PaymentSetup>({ loaded: false, razorpayKeyId: false, razorpaySecret: false, razorpayTestMode: false, supabaseServiceRole: false });
  useEffect(() => {
    fetch("/api/setup-status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setS({ loaded: true, ...d }))
      .catch(() => setS((x) => ({ ...x, loaded: true })));
  }, []);
  return s;
}
