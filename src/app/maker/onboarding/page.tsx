"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, CheckCircle2, Clock, FileText, Lock, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { DocumentType, MakerWithPrivate, VerificationDocument } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { useMakerCtx } from "@/components/workspace/maker-context";
import { verificationLabel, verificationTone } from "@/lib/workspace/labels";
import type { MakerApplicationInput } from "@/lib/data/repository";
import { cn, formatDate } from "@/lib/utils";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader, Panel, lines } from "@/components/workspace/ui";

const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other"];
const BUSINESS_TYPES = ["Sole proprietor", "Family workshop", "Self-help group", "Cooperative", "Partnership", "Private limited", "Not registered yet"];
const STEPS = ["Personal", "Business", "Craft profile", "Verification", "Submit"];
const DOCS: { type: DocumentType; label: string; hint: string; required?: boolean }[] = [
  { type: "identity", label: "Identity proof", hint: "Aadhaar (masked), PAN, voter ID or passport", required: true },
  { type: "business", label: "Business documentation", hint: "Udyam / GST certificate, artisan card, or a letter from your cluster or SHG" },
  { type: "craft_evidence", label: "Craft authenticity evidence", hint: "Photos or video of you making your work, your workshop, raw materials, product photos" },
];

type Form = Omit<MakerApplicationInput, "process" | "materials" | "yearsOfExperience"> & { process: string; materials: string; yearsOfExperience: string };

function toForm(m: MakerWithPrivate | null, name: string, description: string): Form {
  return {
    fullName: m?.name ?? name,
    phone: m?.phone ?? "",
    city: m?.city ?? "",
    state: m?.state ?? "",
    businessName: m?.businessName && m.businessName !== m.name ? m.businessName : "",
    categoryId: m?.categoryId ?? "",
    craft: m?.craft ?? "",
    businessDescription: description,
    yearsOfExperience: m ? String(m.yearsOfExperience) : "",
    businessType: m?.businessType ?? "",
    shortStory: m?.shortStory ?? "",
    biography: m?.biography ?? "",
    process: m?.process.join("\n") ?? "",
    materials: m?.materials.join("\n") ?? "",
  };
}

function validate(step: number, f: Form): string | null {
  if (step === 0) {
    if (f.fullName.trim().length < 2) return "Enter your full name";
    if (!/^(\+91)?[6-9]\d{9}$/.test(f.phone.replace(/[\s-]/g, ""))) return "Enter a 10-digit Indian mobile number";
    if (f.city.trim().length < 2) return "Enter your town or city";
    if (!f.state) return "Choose your state";
  }
  if (step === 1) {
    if (f.businessName.trim().length < 2) return "Enter your business or studio name";
    if (!f.categoryId) return "Choose a craft category";
    if (f.craft.trim().length < 3) return "Describe your craft in a few words, e.g. Kutch weaving";
    if (f.businessDescription.trim().length < 20) return "Write at least a sentence about your business";
    if (!(Number(f.yearsOfExperience) >= 0) || f.yearsOfExperience === "") return "Enter your years of experience";
    if (!f.businessType) return "Choose a business type";
  }
  if (step === 2) {
    if (f.shortStory.trim().length < 20) return "Write a one-line introduction (at least 20 characters)";
    if (f.biography.trim().length < 60) return "Tell your craft story in a few sentences";
    if (lines(f.process).length < 2) return "List at least two steps of your making process";
    if (lines(f.materials).length < 1) return "List the materials you use";
  }
  return null;
}

export default function MakerOnboardingPage() {
  const { maker, loading } = useMakerCtx();
  if (loading) return <Skeleton className="h-[520px] w-full" />;
  const status = maker?.verificationStatus;
  if (status === "submitted" || status === "under_review" || status === "approved") return <ApplicationStatus maker={maker!} />;
  return <Wizard maker={maker} />;
}

// ---------------------------------------------------------------------------

function Wizard({ maker }: { maker: MakerWithPrivate | null }) {
  const { repo, user } = useApp();
  const { data: categories } = useData((r) => r.listCategories());
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(() => toForm(maker, user?.fullName ?? "", ""));
  // Fill the business description from the shop once it loads (render-time adjustment, no effect).
  const { data: shop } = useData((r) => (maker ? r.getShop(maker.id) : Promise.resolve(null)), [maker?.id]);
  const [seeded, setSeeded] = useState<string | null>(null);
  if (shop && seeded !== shop.id) {
    setSeeded(shop.id);
    if (!form.businessDescription) setForm((f) => ({ ...f, businessDescription: shop.description }));
  }
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [agree, setAgree] = useState(false);
  const { data: docs } = useData((r) => (maker ? r.listVerificationDocuments(maker.id) : Promise.resolve([])), [maker?.id]);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function persist() {
    if (!user) return null;
    return repo.saveMakerApplication(
      user.id,
      {
        ...form,
        fullName: form.fullName.trim(),
        phone: form.phone.replace(/[\s-]/g, ""),
        yearsOfExperience: Number(form.yearsOfExperience) || 0,
        process: lines(form.process),
        materials: lines(form.materials),
        businessName: form.businessName.trim() || form.fullName.trim(),
        categoryId: form.categoryId || categories?.[0]?.id || "",
        craft: form.craft.trim() || "Handmade",
      },
      maker?.id,
    );
  }

  async function next() {
    const err = validate(step, form);
    if (err) return toast.error(err);
    if (step <= 2) {
      setSaving(true);
      try {
        await persist();
        toast.success(step === 0 && !maker ? "Draft saved. You can come back any time." : "Saved");
      } catch (e) {
        setSaving(false);
        return toast.error(e instanceof Error ? e.message : "Couldn't save your application");
      }
      setSaving(false);
    }
    if (step === 3 && !docs?.some((d) => d.documentType === "identity")) return toast.error("Please add an identity document to continue.");
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    if (!maker) return;
    if (!agree) return toast.error("Please confirm the declaration");
    setSaving(true);
    try {
      await persist();
      await repo.submitMakerApplication(maker.id);
      setDone(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't submit your application");
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-forest" />
        <h1 className="mt-5 font-display text-[2.4rem] text-forest">Application submitted</h1>
        <p className="mt-3 text-muted">
          Thank you, {form.fullName.split(" ")[0]}. Our verification team reviews applications within 3 to 5 working days. We may call you to see your workshop on video. You&apos;ll get a notification when there&apos;s a decision.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <ButtonLink href="/maker">Go to my studio</ButtonLink>
          <ButtonLink href="/makers" variant="outline">See verified makers</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Become a Verified Maker"
        title={maker?.verificationStatus === "resubmission_required" ? "Update your application" : "Maker application"}
        description="Five short steps. Your progress is saved as you go. Verification documents stay private between you and the Swakriti team."
      />
      {maker?.reviewerNotes && (maker.verificationStatus === "resubmission_required" || maker.verificationStatus === "rejected") && (
        <div className="mb-6 rounded-[6px] border border-terracotta/30 bg-terracotta/5 px-5 py-4 text-sm">
          <p className="font-medium text-terracotta-700">Note from our team</p>
          <p className="mt-1">{maker.reviewerNotes}</p>
        </div>
      )}
      <ol className="mb-8 grid grid-cols-5 gap-2" aria-label="Application steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => (i < step || (maker && i <= 4) ? setStep(i) : undefined)}
              className="w-full text-left"
              aria-current={i === step ? "step" : undefined}
            >
              <span className={cn("block h-1 rounded-full", i <= step ? "bg-forest" : "bg-forest/10")} />
              <span className={cn("mt-2 hidden text-xs sm:block", i === step ? "font-semibold text-forest" : "text-muted")}>
                {i + 1}. {s}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mb-4 text-sm font-medium text-forest sm:hidden">
        Step {step + 1} of 5 · {STEPS[step]}
      </p>

      <Panel>
        {step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fullName" className="sm:col-span-2">
              <Input id="fullName" value={form.fullName} onChange={set("fullName")} autoComplete="name" />
            </Field>
            <Field label="Email" htmlFor="email" hint="From your account. We'll write to you here.">
              <Input id="email" value={user?.email ?? ""} disabled />
            </Field>
            <Field label="Mobile number" htmlFor="phone" hint="Kept private. Used for verification calls.">
              <Input id="phone" type="tel" value={form.phone} onChange={set("phone")} placeholder="98250 12345" autoComplete="tel" />
            </Field>
            <Field label="Town or city" htmlFor="city">
              <Input id="city" value={form.city} onChange={set("city")} autoComplete="address-level2" />
            </Field>
            <Field label="State" htmlFor="state">
              <Select id="state" value={form.state} onChange={set("state")}>
                <option value="">Choose a state</option>
                {STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Business or studio name" htmlFor="businessName" className="sm:col-span-2">
              <Input id="businessName" value={form.businessName} onChange={set("businessName")} placeholder="e.g. Aangan Studio" />
            </Field>
            <Field label="Craft category" htmlFor="categoryId">
              <Select id="categoryId" value={form.categoryId} onChange={set("categoryId")}>
                <option value="">Choose a category</option>
                {categories?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Your craft" htmlFor="craft" hint="In a few words, e.g. Khurja blue pottery">
              <Input id="craft" value={form.craft} onChange={set("craft")} />
            </Field>
            <Field label="Business description" htmlFor="businessDescription" className="sm:col-span-2" hint="What you make, who for, and how many people work with you.">
              <Textarea id="businessDescription" value={form.businessDescription} onChange={set("businessDescription")} />
            </Field>
            <Field label="Years of experience" htmlFor="years">
              <Input id="years" inputMode="numeric" value={form.yearsOfExperience} onChange={set("yearsOfExperience")} />
            </Field>
            <Field label="Business type" htmlFor="businessType">
              <Select id="businessType" value={form.businessType} onChange={set("businessType")}>
                <option value="">Choose one</option>
                {BUSINESS_TYPES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-5">
            <Field label="One-line introduction" htmlFor="shortStory" hint="Shown on your maker card. e.g. Throws and hand-paints cobalt pottery in Khurja, as his father did.">
              <Input id="shortStory" value={form.shortStory} onChange={set("shortStory")} />
            </Field>
            <Field label="Your craft story" htmlFor="biography" hint="How you learned, what the craft means to you and your community.">
              <Textarea id="biography" value={form.biography} onChange={set("biography")} className="min-h-36" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Making process" htmlFor="process" hint="One step per line">
                <Textarea id="process" value={form.process} onChange={set("process")} className="min-h-36" placeholder={"Clay is sieved and kneaded\nPieces are thrown on the wheel\nHand-painted and glazed\nFired in a wood kiln"} />
              </Field>
              <Field label="Materials used" htmlFor="materials" hint="One per line">
                <Textarea id="materials" value={form.materials} onChange={set("materials")} className="min-h-36" placeholder={"Local clay\nCobalt oxide\nLead-free glaze"} />
              </Field>
            </div>
            <p className="text-sm text-muted">You&apos;ll add product photos as craft evidence in the next step, and as listings once you&apos;re verified.</p>
          </div>
        )}

        {step === 3 && maker && <DocumentsStep makerId={maker.id} docs={docs ?? []} />}

        {step === 4 && (
          <div className="space-y-5 text-sm">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {[
                ["Name", form.fullName],
                ["Location", `${form.city}, ${form.state}`],
                ["Business", `${form.businessName} · ${form.businessType}`],
                ["Craft", `${form.craft} · ${form.yearsOfExperience} years`],
                ["Introduction", form.shortStory],
                ["Documents", `${docs?.length ?? 0} uploaded`],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">{k}</dt>
                  <dd className="mt-0.5">{v}</dd>
                </div>
              ))}
            </dl>
            <label className="flex items-start gap-3 rounded-[6px] bg-sage/60 p-4">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-forest" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>
                I confirm that the products I will sell are handmade by me or my workshop, and that the documents I&apos;ve shared are genuine. I agree to a short video visit of my workshop if asked.
              </span>
            </label>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </Button>
          {step < 4 ? (
            <Button onClick={next} loading={saving}>
              {step <= 2 ? "Save and continue" : "Continue"}
            </Button>
          ) : (
            <Button onClick={submit} loading={saving} disabled={!agree}>
              Submit application
            </Button>
          )}
        </div>
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------------------

function DocumentsStep({ makerId, docs }: { makerId: string; docs: VerificationDocument[] }) {
  const { repo, user } = useApp();
  const [busy, setBusy] = useState<DocumentType | null>(null);
  const inputs = useRef<Partial<Record<DocumentType, HTMLInputElement | null>>>({});

  async function upload(type: DocumentType, file: File) {
    if (!user) return;
    setBusy(type);
    try {
      const up = await repo.uploadFile(user.id, "document", file, type);
      await repo.addVerificationDocument(makerId, { documentType: type, fileName: up.name, storagePath: up.path });
      toast.success(`${file.name} added`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-[6px] bg-sage/60 px-4 py-3 text-sm text-forest">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        Documents are stored privately. Only you and the Swakriti verification team can open them. They are never shown on your public profile.
        {repo.mode === "demo" && " In demo mode, only the file name is recorded; the file itself never leaves your device."}
      </p>
      {DOCS.map((d) => {
        const mine = docs.filter((x) => x.documentType === d.type);
        return (
          <div key={d.type} className="rounded-[6px] border border-line p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">
                  {d.label} {d.required ? <span className="text-terracotta">*</span> : <span className="text-xs font-normal text-muted">(recommended)</span>}
                </p>
                <p className="text-sm text-muted">{d.hint}</p>
              </div>
              <Button size="sm" variant="outline" loading={busy === d.type} onClick={() => inputs.current[d.type]?.click()}>
                <Upload className="h-4 w-4" /> Upload
              </Button>
              <input
                ref={(el) => {
                  inputs.current[d.type] = el;
                }}
                type="file"
                accept="image/*,.pdf,.zip,video/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload(d.type, f);
                  e.target.value = "";
                }}
              />
            </div>
            {mine.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {mine.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-3 rounded bg-ivory-200/70 px-3 py-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-muted" />
                      <span className="truncate">{x.fileName}</span>
                    </span>
                    <button onClick={() => repo.removeVerificationDocument(x.id)} className="text-muted hover:text-terracotta" aria-label={`Remove ${x.fileName}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------

function ApplicationStatus({ maker }: { maker: MakerWithPrivate }) {
  const steps = [
    { key: "submitted", label: "Submitted", done: true, at: maker.submittedAt },
    { key: "under_review", label: "Under review", done: maker.verificationStatus !== "submitted" },
    { key: "approved", label: "Verified Maker", done: maker.verificationStatus === "approved", at: maker.verifiedAt },
  ];
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Verification" title={maker.verificationStatus === "approved" ? "You're a Verified Maker" : "Your application is with us"} />
      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={verificationTone[maker.verificationStatus]}>{verificationLabel[maker.verificationStatus]}</Badge>
          {maker.submittedAt && <span className="text-sm text-muted">Submitted {formatDate(maker.submittedAt)}</span>}
        </div>
        <ol className="mt-6 space-y-5">
          {steps.map((s) => (
            <li key={s.key} className="flex items-start gap-4">
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border", s.done ? "border-forest bg-forest text-ivory" : "border-line text-muted")}>
                {s.done ? (s.key === "approved" ? <BadgeCheck className="h-4 w-4" /> : <Check className="h-4 w-4" />) : <Clock className="h-4 w-4" />}
              </span>
              <div>
                <p className={cn("font-medium", s.done ? "text-forest" : "text-muted")}>{s.label}</p>
                {s.at && <p className="text-xs text-muted">{formatDate(s.at)}</p>}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-muted">
          {maker.verificationStatus === "approved"
            ? "Your starter kit is ready and your pod will be in touch. You can now add products."
            : "We review applications within 3 to 5 working days and may call you for a short video visit of your workshop."}
        </p>
        <div className="mt-6 flex gap-3">
          <ButtonLink href="/maker">Go to my studio</ButtonLink>
          {maker.verificationStatus === "approved" && (
            <Link href="/maker/products/new" className="inline-flex h-11 items-center px-3 text-sm font-medium text-forest underline-offset-4 hover:underline">
              Add your first product
            </Link>
          )}
        </div>
      </Panel>
    </div>
  );
}
