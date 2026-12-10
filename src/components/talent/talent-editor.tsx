"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, FileText, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import { confirmTalent, deleteTalentDocument, loadMyTalent, runParser, saveDemoDraft, talentDocumentUrl } from "@/lib/talent/client";
import { groupTags, parserLabel } from "@/lib/talent/tags";
import {
  ACHIEVEMENT_CATEGORIES, CATEGORY_LABEL, DOC_KINDS, DOMAINS, EDUCATION_LEVELS, EXPERIENCE_LEVELS, HANDLE_FIELDS, LANGUAGES, SKILLS, slugify, tagLabel,
  type DocKind, type TagCategory,
} from "@/lib/talent/taxonomy";
import type { Handles, TalentProfile, TalentTag } from "@/lib/talent/types";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { Panel } from "@/components/workspace/ui";
import { TagChip } from "./tag-chip";

const ACCEPT = ".pdf,.docx,.jpg,.jpeg,.png,.webp,application/pdf,image/*";
const guessKind = (name: string): DocKind =>
  /resume|cv/i.test(name) ? "resume" : /marksheet|mark|result|cbse|gseb|hsc|ssc|board|digilocker/i.test(name) ? "marksheet" : /certif/i.test(name) ? "certificate" : "other";

const ADDABLE: { category: TagCategory; options: { id: string; label: string }[] }[] = [
  { category: "skill", options: SKILLS },
  { category: "domain", options: DOMAINS },
  { category: "language", options: [...LANGUAGES] },
  { category: "education", options: [...EDUCATION_LEVELS] },
  { category: "achievement", options: [...ACHIEVEMENT_CATEGORIES] },
  { category: "experience", options: [...EXPERIENCE_LEVELS] },
];

export function TalentEditor() {
  const { user, mode } = useApp();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TalentProfile | null>(null);
  const [tags, setTags] = useState<TalentTag[]>([]);
  const [dirty, setDirty] = useState(false);
  const [handles, setHandles] = useState<Handles>({});
  const [pasted, setPasted] = useState("");
  const [picked, setPicked] = useState<{ file: File; kind: DocKind }[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    loadMyTalent(mode, user.id)
      .then(({ profile: p, confirmedTags, suggestedTags }) => {
        if (!alive) return;
        setProfile(p);
        setHandles(p?.handles ?? {});
        setPasted(p?.pastedText ?? "");
        // After a fresh parse, start from the suggestions but keep tags the person added by hand.
        const base = p?.status === "parsed" ? mergeSelf(suggestedTags, confirmedTags) : confirmedTags;
        setTags(base);
        setDirty(p?.status === "parsed");
      })
      .catch((e) => alive && setLoadError(e instanceof Error ? e.message : "Couldn't load your profile"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user, mode]);

  const groups = useMemo(() => groupTags(tags), [tags]);
  if (!user) return null;
  if (loading) return <Skeleton className="h-[480px] w-full" />;
  if (loadError) return <Panel title="Skills profile unavailable"><p className="text-sm text-terracotta">{loadError}</p></Panel>;

  const docs = profile?.documents ?? [];
  const x = profile?.extraction ?? null;

  function pick(list: FileList | null) {
    if (!list) return;
    const next = [...picked];
    for (const file of Array.from(list)) {
      if (file.size > 8 * 1024 * 1024) {
        toast.error(`${file.name} is over 8 MB`);
        continue;
      }
      next.push({ file, kind: guessKind(file.name) });
    }
    setPicked(next.slice(0, 6));
  }

  async function parse() {
    setParsing(true);
    setNotes([]);
    try {
      const res = await runParser({ files: picked, handles, pastedText: pasted });
      const merged = mergeSelf(res.profile.tags, tags);
      const next = { ...res.profile, userId: mode === "demo" ? user!.id : res.profile.userId, documents: mode === "demo" ? [...docs, ...res.profile.documents] : res.profile.documents };
      setProfile(next);
      setTags(merged);
      setDirty(true);
      setPicked([]);
      setNotes(res.notes);
      if (mode === "demo") saveDemoDraft({ ...next, tags: merged });
      toast.success(`Found ${res.profile.tags.length} tags. Review them below, then confirm.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The parser failed");
    } finally {
      setParsing(false);
    }
  }

  async function confirm() {
    if (!profile && !tags.length) return;
    setSaving(true);
    try {
      const base: TalentProfile = profile ?? emptyProfile(user!.id);
      await confirmTalent(mode, { ...base, handles, pastedText: pasted }, tags);
      setProfile({ ...base, handles, pastedText: pasted, status: "confirmed", confirmedAt: new Date().toISOString(), tags });
      setDirty(false);
      toast.success("Skills profile saved. Your pod matches use these tags.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  async function removeDoc(id: string) {
    const d = docs.find((x) => x.id === id);
    if (!d || !profile) return;
    try {
      await deleteTalentDocument(mode, d);
      setProfile({ ...profile, documents: docs.filter((x) => x.id !== id) });
      toast.success(`${d.fileName} removed. Run the parser again to update your tags.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't remove");
    }
  }

  async function openDoc(path: string) {
    try {
      window.open(await talentDocumentUrl(path), "_blank", "noopener");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't open");
    }
  }

  function removeTag(t: TalentTag) {
    setTags(tags.filter((x) => !(x.category === t.category && x.tag === t.tag)));
    setDirty(true);
  }
  function addTag(category: TagCategory, id: string, customLabel?: string) {
    const tag = customLabel ? `other:${slugify(customLabel)}` : id;
    if (!tag || tags.some((t) => t.category === category && t.tag === tag)) return;
    // Only one experience level at a time
    const rest = category === "experience" ? tags.filter((t) => t.category !== "experience") : tags;
    setTags([...rest, { category, tag, label: customLabel?.trim() || tagLabel(category, id), confidence: 0.6, source: "self", evidence: "Added by me" }]);
    setDirty(true);
  }

  const status = profile?.status ?? "draft";
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge tone={status === "confirmed" && !dirty ? "forest" : status === "parsed" || dirty ? "gold" : "muted"}>
          {status === "confirmed" && !dirty ? "Confirmed" : dirty ? "Review and confirm" : "Not started"}
        </Badge>
        {profile?.parser && <span className="text-muted">Last read {profile.parsedAt ? new Date(profile.parsedAt).toLocaleString("en-IN") : ""} by {parserLabel(profile.parser, profile.parserModel)}</span>}
      </div>

      <Panel title="1. Documents" description="Resume, DigiLocker board results, certificates and proof of achievements. PDF, Word, JPG or PNG, up to 8 MB each.">
        {docs.length > 0 && (
          <ul className="mb-4 divide-y divide-line rounded-[6px] border border-line">
            {docs.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <FileText className="h-4 w-4 shrink-0 text-muted" />
                <span className="min-w-0 flex-1 truncate">{d.fileName}</span>
                <Badge tone="muted">{DOC_KINDS.find((k) => k.id === d.kind)?.label.split(" (")[0] ?? d.kind}</Badge>
                {d.storagePath && (
                  <button type="button" onClick={() => openDoc(d.storagePath!)} className="text-forest hover:underline" aria-label={`Open ${d.fileName}`}>
                    <ExternalLink className="h-4 w-4" />
                  </button>
                )}
                {mode !== "demo" && (
                  <button type="button" onClick={() => removeDoc(d.id)} className="text-terracotta" aria-label={`Remove ${d.fileName}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {picked.length > 0 && (
          <ul className="mb-4 space-y-2">
            {picked.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 rounded-[6px] border border-dashed border-forest/30 px-3 py-2 text-sm">
                <Upload className="h-4 w-4 text-forest" />
                <span className="min-w-0 flex-1 truncate">{p.file.name}</span>
                <Select aria-label="Document type" value={p.kind} onChange={(e) => setPicked(picked.map((q, j) => (j === i ? { ...q, kind: e.target.value as DocKind } : q)))} className="h-8 w-auto text-xs">
                  {DOC_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                </Select>
                <button type="button" onClick={() => setPicked(picked.filter((_, j) => j !== i))} className="text-muted" aria-label="Remove file"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-[6px] border-2 border-dashed border-line px-4 py-6 text-center text-sm text-muted hover:border-forest/40">
          <Upload className="h-6 w-6 text-forest" />
          <span><span className="font-medium text-forest">Choose files</span> or drop them here</span>
          <input type="file" multiple accept={ACCEPT} className="sr-only" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
        </label>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          <strong>DigiLocker:</strong> open DigiLocker, go to Issued Documents, open your Class 10 / 12 marksheet or university result and download the PDF, then upload it here.
          Please <strong>don&apos;t upload Aadhaar, PAN or other ID cards</strong>. Files are private: only you and the Swakriti team can open them.
        </p>
      </Panel>

      <Panel title="2. Profiles and links" description="We only save what you type here. We don't visit or scrape your LinkedIn or social accounts.">
        <div className="grid gap-4 sm:grid-cols-2">
          {HANDLE_FIELDS.map((h) => (
            <div key={h.id}>
              <Label htmlFor={`h-${h.id}`}>{h.label}</Label>
              <Input id={`h-${h.id}`} placeholder={h.placeholder} value={handles[h.id] ?? ""} maxLength={200} onChange={(e) => { setHandles({ ...handles, [h.id]: e.target.value }); setDirty(true); }} />
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Label htmlFor="pasted">Paste from LinkedIn or anywhere else (optional)</Label>
          <Textarea id="pasted" rows={6} maxLength={15000} placeholder="Copy your LinkedIn About, Experience, Licenses & certifications and Projects sections and paste them here." value={pasted} onChange={(e) => { setPasted(e.target.value); setDirty(true); }} />
        </div>
      </Panel>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={parse} loading={parsing} disabled={parsing || (!picked.length && !docs.length && !pasted.trim() && !Object.values(handles).some(Boolean))}>
          <Sparkles className="h-4 w-4" /> {profile?.parsedAt ? "Read everything again" : "Read my documents"}
        </Button>
        {parsing && <span className="flex items-center gap-2 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin" /> Reading your documents. This takes up to a minute.</span>}
      </div>

      {notes.length > 0 && (
        <div className="rounded-[6px] border border-gold/40 bg-gold/10 p-3 text-sm text-[#7d6230]">
          {notes.map((n, i) => <p key={i}>{n}</p>)}
        </div>
      )}

      <Panel
        title="3. Your tags"
        description="Check what we found. Remove anything that's wrong and add what's missing, then confirm. Hover a tag to see where it came from."
        action={<Button onClick={confirm} loading={saving} disabled={!tags.length || (!dirty && status === "confirmed")}><CheckCircle2 className="h-4 w-4" /> Confirm my tags</Button>}
      >
        {x?.headline && <p className="font-display text-xl text-forest">{x.headline}</p>}
        {x?.summary && <p className="mt-1 text-sm text-muted">{x.summary}</p>}
        {x?.warnings?.length ? (
          <ul className="mt-3 space-y-1 text-sm text-terracotta">
            {x.warnings.map((w, i) => <li key={i} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {w}</li>)}
          </ul>
        ) : null}
        {!tags.length && <p className="text-sm text-muted">No tags yet. Add documents or links above and press &ldquo;Read my documents&rdquo;, or add tags yourself below.</p>}
        <div className="mt-4 space-y-4">
          {groups.map((g) => (
            <div key={g.category}>
              <p className="eyebrow mb-2 text-muted">{g.label}</p>
              <div className="flex flex-wrap gap-2">{g.tags.map((t) => <TagChip key={t.category + t.tag} tag={t} onRemove={() => removeTag(t)} />)}</div>
            </div>
          ))}
        </div>
        <AddTag onAdd={addTag} />

        {x && (x.education.length > 0 || x.achievements.length > 0 || x.experience.length > 0) && (
          <div className="mt-6 grid gap-5 border-t border-line pt-5 text-sm md:grid-cols-3">
            {x.education.length > 0 && (
              <div>
                <p className="eyebrow mb-2 text-muted">Education found</p>
                <ul className="space-y-1.5">{x.education.map((e, i) => <li key={i}><span className="font-medium">{tagLabel("education", e.level)}</span>{[e.program, e.institution || e.boardOrUniversity, e.year, e.score].filter(Boolean).map((s) => ` · ${s}`).join("")}</li>)}</ul>
              </div>
            )}
            {x.experience.length > 0 && (
              <div>
                <p className="eyebrow mb-2 text-muted">Experience found</p>
                <ul className="space-y-1.5">{x.experience.map((e, i) => <li key={i}><span className="font-medium">{e.title}</span>{[e.organisation, e.duration, e.kind].filter(Boolean).map((s) => ` · ${s}`).join("")}</li>)}</ul>
              </div>
            )}
            {x.achievements.length > 0 && (
              <div>
                <p className="eyebrow mb-2 text-muted">Achievements found</p>
                <ul className="space-y-1.5">{x.achievements.map((a, i) => <li key={i}>{a.title}{a.year ? ` (${a.year})` : ""}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

function AddTag({ onAdd }: { onAdd: (c: TagCategory, id: string, custom?: string) => void }) {
  const [category, setCategory] = useState<TagCategory>("skill");
  const [id, setId] = useState("");
  const [custom, setCustom] = useState("");
  const options = ADDABLE.find((a) => a.category === category)!.options;
  return (
    <div className="mt-5 flex flex-wrap items-end gap-2 border-t border-line pt-4">
      <div>
        <Label htmlFor="add-cat" className="text-xs">Add a tag</Label>
        <Select id="add-cat" value={category} onChange={(e) => { setCategory(e.target.value as TagCategory); setId(""); }} className="h-9 w-auto text-sm">
          {ADDABLE.map((a) => <option key={a.category} value={a.category}>{CATEGORY_LABEL[a.category]}</option>)}
        </Select>
      </div>
      <Select aria-label="Tag" value={id} onChange={(e) => setId(e.target.value)} className="h-9 w-auto min-w-48 text-sm">
        <option value="">Choose…</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        {category === "skill" && <option value="__custom">Something else…</option>}
      </Select>
      {id === "__custom" && <Input aria-label="Skill name" placeholder="e.g. Kutch embroidery" value={custom} maxLength={60} onChange={(e) => setCustom(e.target.value)} className="h-9 w-52 text-sm" />}
      <Button
        size="sm"
        variant="outline"
        disabled={!id || (id === "__custom" && !custom.trim())}
        onClick={() => {
          if (id === "__custom") onAdd("skill", "", custom.trim());
          else onAdd(category, id);
          setId("");
          setCustom("");
        }}
      >
        Add
      </Button>
    </div>
  );
}

/** Keep the tags a person added by hand when a new parse comes in. */
function mergeSelf(fresh: TalentTag[], previous: TalentTag[]) {
  const out = [...fresh];
  for (const t of previous) {
    if (t.source === "self" && !out.some((x) => x.category === t.category && x.tag === t.tag)) out.push(t);
  }
  return out;
}

function emptyProfile(userId: string): TalentProfile {
  return { userId, freelancerId: null, handles: {}, pastedText: "", extraction: null, parser: null, status: "draft", parsedAt: null, confirmedAt: null, tags: [], documents: [] };
}
