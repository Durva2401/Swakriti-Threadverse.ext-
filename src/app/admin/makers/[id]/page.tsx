"use client";

import { use, useState } from "react";
import { ArrowLeft, ExternalLink, FileText, Lock, Wand2 } from "lucide-react";
import { toast } from "sonner";
import type { FreelancerProfile, FreelancerRole, MakerWithPrivate, Pod, StarterKit, VerificationDocument } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { roleLabel, roleOrder, verificationLabel, verificationTone } from "@/lib/workspace/labels";
import { formatDate } from "@/lib/utils";
import { Avatar, Badge, Skeleton } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/workspace/ui";
import { StarterKitTracker } from "@/components/workspace/starter-kit";

const docLabel = { identity: "Identity proof", business: "Business documentation", craft_evidence: "Craft authenticity evidence", other: "Other" };
type Decision = "under_review" | "approved" | "rejected" | "resubmission_required";

export default function AdminMakerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data } = useData(async (r) => {
    const [makers, docs, pods, freelancers, kit, categories] = await Promise.all([
      r.listAllMakers(),
      r.listVerificationDocuments(id),
      r.listPods(),
      r.listFreelancers(),
      r.getStarterKit(id),
      r.listCategories(),
    ]);
    const maker = makers.find((m) => m.id === id) ?? null;
    const shop = maker ? await r.getShop(id) : null;
    return { maker, docs, pods, freelancers, kit, categories, shop };
  }, [id]);
  if (!data) return <Skeleton className="h-[600px] w-full" />;
  if (!data.maker) return <p className="text-muted">Maker not found.</p>;
  return <Detail {...data} maker={data.maker} />;
}

function Detail({
  maker,
  docs,
  pods,
  freelancers,
  kit,
  categories,
  shop,
}: {
  maker: MakerWithPrivate;
  docs: VerificationDocument[];
  pods: Pod[];
  freelancers: FreelancerProfile[];
  kit: StarterKit | null;
  categories: { id: string; name: string }[];
  shop: { name: string; description: string } | null;
}) {
  const { repo } = useApp();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);
  const pod = pods.find((p) => p.makerId === maker.id);
  const approved = maker.verificationStatus === "approved";

  async function decide() {
    if (!decision) return;
    if ((decision === "resubmission_required" || decision === "rejected") && notes.trim().length < 10) return toast.error("Tell the maker what to change (at least a sentence).");
    setBusy(true);
    try {
      await repo.reviewMakerApplication(maker.id, decision, notes.trim() || undefined);
      toast.success(decision === "approved" ? `${maker.name} is now a Verified Maker` : `Marked: ${verificationLabel[decision]}`);
      setDecision(null);
      setNotes("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save the decision");
    } finally {
      setBusy(false);
    }
  }

  async function openDoc(d: VerificationDocument) {
    if (!d.storagePath || d.storagePath.startsWith("sample/")) return toast("Sample application: no file attached (demo data).");
    try {
      const url = await repo.getPrivateFileUrl("document", d.storagePath);
      if (url) window.open(url, "_blank", "noopener");
      else toast("In demo mode only the file name is stored.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't open the file");
    }
  }

  async function autoPod() {
    setBusy(true);
    try {
      const p = await repo.autoAssignPod(maker.id);
      toast.success(`${p.name} created and assigned`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't assign a pod");
      setManual(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <ButtonLink href="/admin/makers" variant="link" size="sm" className="mb-2"><ArrowLeft className="h-4 w-4" /> Maker verification</ButtonLink>
      <PageHeader
        eyebrow={shop?.name ?? maker.businessName}
        title={maker.name}
        description={maker.shortStory}
        action={
          <>
            <Badge tone={verificationTone[maker.verificationStatus]}>{verificationLabel[maker.verificationStatus]}</Badge>
            {approved && <ButtonLink href={`/makers/${maker.slug}`} variant="outline" size="sm"><ExternalLink className="h-4 w-4" /> Public page</ButtonLink>}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-6">
          <Panel title="Application">
            <div className="flex items-center gap-4">
              <Avatar initials={maker.initials} tone={maker.portraitTone} size={56} />
              <dl className="grid flex-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Craft</dt><dd>{maker.craft} · {categories.find((c) => c.id === maker.categoryId)?.name}</dd></div>
                <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Location</dt><dd>{maker.city}, {maker.state}</dd></div>
                <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Experience</dt><dd>{maker.yearsOfExperience} years · {maker.businessType ?? "Not stated"}</dd></div>
                <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Submitted</dt><dd>{maker.submittedAt ? formatDate(maker.submittedAt) : "Draft"}</dd></div>
              </dl>
            </div>
            {shop?.description && <p className="mt-5 text-sm"><span className="font-medium">Business: </span>{shop.description}</p>}
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{maker.biography}</p>
            <div className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
              <div><p className="text-xs uppercase tracking-[0.08em] text-muted">Making process</p><ol className="mt-1 list-decimal pl-5">{maker.process.map((p) => <li key={p}>{p}</li>)}</ol></div>
              <div><p className="text-xs uppercase tracking-[0.08em] text-muted">Materials</p><ul className="mt-1 list-disc pl-5">{maker.materials.map((p) => <li key={p}>{p}</li>)}</ul></div>
            </div>
          </Panel>
          <Panel title="Private contact" description="Visible to admins only">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Email</dt><dd>{maker.email ?? "–"}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Phone</dt><dd>{maker.phone ?? "–"}</dd></div>
            </dl>
          </Panel>
          <Panel title="Verification documents" action={<span className="flex items-center gap-1 text-xs text-muted"><Lock className="h-3.5 w-3.5" /> Private</span>}>
            {docs.length === 0 ? <p className="text-sm text-muted">No documents uploaded yet.</p> : (
              <ul className="space-y-2">
                {docs.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-line px-3.5 py-2.5 text-sm">
                    <button onClick={() => openDoc(d)} className="flex min-w-0 items-center gap-2 text-left hover:text-forest">
                      <FileText className="h-4 w-4 shrink-0 text-muted" />
                      <span className="min-w-0"><span className="block font-medium">{docLabel[d.documentType]}</span><span className="block truncate text-xs text-muted">{d.fileName}</span></span>
                    </button>
                    <Badge tone={verificationTone[d.status]}>{verificationLabel[d.status]}</Badge>
                  </li>
                ))}
              </ul>
            )}
            {maker.reviewerNotes && <p className="mt-4 rounded bg-terracotta/5 px-3 py-2 text-sm"><span className="font-medium">Last note to maker: </span>{maker.reviewerNotes}</p>}
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Decision">
            <div className="grid gap-2">
              {maker.verificationStatus === "submitted" && <Button variant="outline" onClick={() => setDecision("under_review")}>Start review</Button>}
              {!approved && <Button onClick={() => setDecision("approved")} disabled={maker.verificationStatus === "draft"}>Approve as Verified Maker</Button>}
              {!approved && <Button variant="secondary" onClick={() => setDecision("resubmission_required")} disabled={maker.verificationStatus === "draft"}>Request resubmission</Button>}
              <Button variant="ghost" className="text-terracotta hover:bg-terracotta/10" onClick={() => setDecision("rejected")} disabled={maker.verificationStatus === "draft"}>
                {approved ? "Revoke verification" : "Reject application"}
              </Button>
              {maker.verificationStatus === "draft" && <p className="text-xs text-muted">This application hasn&apos;t been submitted yet.</p>}
            </div>
          </Panel>
          {approved && (
            <Panel title="Pod">
              {pod ? (
                <div className="text-sm">
                  <p className="font-display text-xl text-forest">{pod.name}</p>
                  <ul className="mt-2 space-y-1">
                    {roleOrder.map((r) => {
                      const f = freelancers.find((x) => x.id === pod.members.find((m) => m.role === r)?.freelancerId);
                      return <li key={r} className="flex justify-between gap-3"><span className="text-muted">{roleLabel[r]}</span><span>{f?.name ?? "Unassigned"}</span></li>;
                    })}
                  </ul>
                  <ButtonLink href="/admin/pods" variant="link" size="sm" className="mt-2">Manage pods</ButtonLink>
                </div>
              ) : (
                <div className="grid gap-2">
                  <p className="text-sm text-muted">No pod yet. Auto-assign picks one available freelancer per role, preferring those with fewer pods and higher ratings.</p>
                  <Button onClick={autoPod} loading={busy}><Wand2 className="h-4 w-4" /> Auto-assign a pod</Button>
                  <Button variant="outline" onClick={() => setManual(true)}>Assign manually</Button>
                </div>
              )}
            </Panel>
          )}
          {kit && (
            <Panel title="Starter kit">
              <StarterKitTracker kit={kit} editable />
            </Panel>
          )}
        </div>
      </div>

      <Dialog open={!!decision} onClose={() => setDecision(null)} title={decision ? (decision === "approved" ? "Approve maker" : verificationLabel[decision]) : ""}>
        <div className="space-y-4 px-6 py-5">
          <p className="text-sm text-muted">
            {decision === "approved" && `${maker.name} gets the Verified Maker badge, a shop, an eight-step starter kit, and can submit products. They'll be notified.`}
            {decision === "under_review" && "The maker sees that their application is being reviewed."}
            {decision === "resubmission_required" && "The maker can edit the application and upload new documents, then submit again."}
            {decision === "rejected" && (approved ? "The maker loses the badge and their products stop showing in the marketplace." : "The maker is told their application wasn't approved.")}
          </p>
          <Field label={decision === "approved" || decision === "under_review" ? "Note (optional)" : "Message to the maker"} htmlFor="notes">
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={decision === "resubmission_required" ? "e.g. Please upload clearer photos of work in progress." : ""} />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDecision(null)}>Cancel</Button>
            <Button onClick={decide} loading={busy} variant={decision === "rejected" ? "terracotta" : "primary"}>Confirm</Button>
          </div>
        </div>
      </Dialog>

      {manual && <ManualPodDialog makerId={maker.id} makerName={maker.businessName} onClose={() => setManual(false)} pods={pods} freelancers={freelancers} />}
    </div>
  );
}

function ManualPodDialog({
  makerId,
  makerName,
  onClose,
  pods,
  freelancers,
}: {
  makerId: string;
  makerName: string;
  onClose: () => void;
  pods: { id: string; name: string; makerId: string | null }[];
  freelancers: { id: string; name: string; role: FreelancerRole; status: string; availability: string }[];
}) {
  const { repo } = useApp();
  const free = pods.filter((p) => !p.makerId);
  const [mode, setMode] = useState<"new" | "existing">(free.length ? "existing" : "new");
  const [podId, setPodId] = useState(free[0]?.id ?? "");
  const [members, setMembers] = useState<Partial<Record<FreelancerRole, string>>>({});
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      if (mode === "existing") {
        if (!podId) return toast.error("Choose a pod");
        await repo.assignPodToMaker(podId, makerId);
      } else {
        await repo.createPod(`Pod ${makerName.split(" ")[0]}`, members, makerId);
      }
      toast.success("Pod assigned");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't assign the pod");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onClose={onClose} title="Assign a pod manually">
      <div className="space-y-4 px-6 py-5">
        {free.length > 0 && (
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="radio" checked={mode === "existing"} onChange={() => setMode("existing")} className="accent-forest" /> Existing pod</label>
            <label className="flex items-center gap-2"><input type="radio" checked={mode === "new"} onChange={() => setMode("new")} className="accent-forest" /> New pod</label>
          </div>
        )}
        {mode === "existing" ? (
          <Field label="Unassigned pod" htmlFor="pod">
            <Select id="pod" value={podId} onChange={(e) => setPodId(e.target.value)}>
              {free.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
        ) : (
          roleOrder.map((r) => (
            <Field key={r} label={roleLabel[r]} htmlFor={`m-${r}`}>
              <Select id={`m-${r}`} value={members[r] ?? ""} onChange={(e) => setMembers({ ...members, [r]: e.target.value || undefined })}>
                <option value="">Leave empty for now</option>
                {freelancers.filter((f) => f.role === r && f.status === "active").map((f) => <option key={f.id} value={f.id}>{f.name}{f.availability === "full" ? " (fully booked)" : ""}</option>)}
              </Select>
            </Field>
          ))
        )}
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={busy}>Assign</Button>
        </div>
      </div>
    </Dialog>
  );
}
