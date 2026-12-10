"use client";

import { useState } from "react";
import { FileText, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { useMakerCtx } from "@/components/workspace/maker-context";
import { verificationLabel, verificationTone } from "@/lib/workspace/labels";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/workspace/ui";

const docLabel = { identity: "Identity proof", business: "Business documentation", craft_evidence: "Craft evidence", other: "Other" };

export default function MakerSettingsPage() {
  const { user, repo, signOut, mode } = useApp();
  const router = useRouter();
  const { maker } = useMakerCtx();
  const { data: docs } = useData((r) => (maker ? r.listVerificationDocuments(maker.id) : Promise.resolve([])), [maker?.id]);
  const [phone, setPhone] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function savePhone() {
    if (!maker || phone === null) return;
    setSaving(true);
    try {
      await repo.updateMakerProfile(maker.id, { phone: phone.replace(/[\s-]/g, "") });
      toast.success("Phone number saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Settings" title="Account and verification" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Account">
          <div className="grid gap-5">
            <Field label="Name" htmlFor="name"><Input id="name" value={user?.fullName ?? ""} disabled /></Field>
            <Field label="Email" htmlFor="email" hint={mode === "demo" ? "Demo account" : "Sign-in email"}><Input id="email" value={user?.email ?? ""} disabled /></Field>
            {maker && (
              <div className="flex items-end gap-2">
                <Field label="Mobile number" htmlFor="phone" className="flex-1" hint="Private. Only you and the Swakriti team see it.">
                  <Input id="phone" value={phone ?? maker.phone ?? ""} onChange={(e) => setPhone(e.target.value)} />
                </Field>
                <Button variant="outline" onClick={savePhone} loading={saving} disabled={phone === null} className="mb-[26px]">Save</Button>
              </div>
            )}
            <Button variant="ghost" className="justify-start" onClick={async () => { await signOut(); router.push("/"); }}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </div>
        </Panel>
        <Panel title="Verification" action={maker && <Badge tone={verificationTone[maker.verificationStatus]}>{verificationLabel[maker.verificationStatus]}</Badge>}>
          {!maker ? (
            <ButtonLink href="/maker/onboarding">Start your application</ButtonLink>
          ) : (
            <>
              {maker.verifiedAt && <p className="text-sm text-muted">Verified on {formatDate(maker.verifiedAt)}</p>}
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">Documents (private)</p>
              <ul className="mt-2 space-y-1.5">
                {(docs ?? []).map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded bg-ivory-200/70 px-3 py-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2"><FileText className="h-4 w-4 shrink-0 text-muted" /><span className="truncate">{docLabel[d.documentType]} · {d.fileName}</span></span>
                    <Badge tone={verificationTone[d.status]}>{verificationLabel[d.status]}</Badge>
                  </li>
                ))}
                {docs?.length === 0 && <li className="text-sm text-muted">No documents uploaded.</li>}
              </ul>
              <ButtonLink href="/maker/onboarding" variant="outline" size="sm" className="mt-4">View application</ButtonLink>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
