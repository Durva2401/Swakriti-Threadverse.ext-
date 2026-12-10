"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode, Smartphone } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { inr } from "@/lib/utils";

/**
 * Demo UPI QR. It is deliberately NOT a payable UPI link (scanning it shows text only),
 * so nobody can send real money to a made-up UPI ID. Real, scannable UPI QR codes come
 * from Razorpay Checkout once TEST keys are in .env.local.
 */
export function UpiQrDialog({
  open,
  amount,
  onClose,
  onPaid,
  busy,
}: {
  open: boolean;
  amount: number;
  onClose: () => void;
  onPaid: () => void;
  busy?: boolean;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(300);

  useEffect(() => {
    if (!open) return;
    const payload = `SWAKRITI DEMO PAYMENT | ${inr(amount)} | not a real UPI request | ${Date.now()}`;
    QRCode.toDataURL(payload, { width: 260, margin: 1, color: { dark: "#173D32", light: "#FFFFFF" } }).then(setSrc).catch(() => setSrc(null));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeconds(300);
    const t = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [open, amount]);

  return (
    <Dialog open={open} onClose={onClose} title="Scan to pay with UPI" description="Demo mode: sample QR, no money is charged.">
      <div className="flex flex-col items-center px-6 pb-6 pt-5 text-center">
        <p className="text-sm text-muted">Amount</p>
        <p className="font-display text-3xl text-forest">{inr(amount)}</p>
        <div className="mt-4 rounded-[6px] border border-line bg-white p-3">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="Demo UPI QR code" width={220} height={220} />
          ) : (
            <div className="flex h-[220px] w-[220px] items-center justify-center text-muted"><QrCode className="h-10 w-10" /></div>
          )}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <Smartphone className="h-3.5 w-3.5" /> Google Pay · PhonePe · Paytm · BHIM · any UPI app
        </p>
        <p className="mt-1 text-xs text-muted">QR expires in {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>
        <p className="mt-4 rounded-[6px] bg-gold/10 px-4 py-3 text-left text-xs text-[#6d5428]">
          This is a sample QR for the demo. For a real scannable UPI QR, add Razorpay TEST keys to <code>.env.local</code> and
          choose &quot;Google Pay / UPI&quot; at checkout.
        </p>
        <Button className="mt-5 w-full" size="lg" loading={busy} disabled={seconds === 0} onClick={onPaid}>
          I&apos;ve paid: simulate success
        </Button>
        <button type="button" onClick={onClose} className="mt-3 text-sm text-muted underline underline-offset-2">Cancel</button>
      </div>
    </Dialog>
  );
}
