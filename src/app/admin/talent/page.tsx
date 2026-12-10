"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, ExternalLink, FileText, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { FreelancerProfile, FreelancerRole } from "@/lib/types";
import { useApp } from "@/lib/app-provider";
import { useData } from "@/lib/hooks/use-data";
import { roleLabel, roleOrder } from "@/lib/workspace/labels";
import { listAllTalent, setTagVerified, talentDocumentUrl, type AdminTalentRow } from "@/lib/talent/client";
import { rankFreelancers, tagsFromProfileSkills, type Candidate, type TaskRequirement } from "@/lib/talent/match";
import { matchSkills, suggestRequirements } from "@/lib/talent/rules";
import { groupTags, parserLabel } from "@/lib/talent/tags";
import { CATEGORY_LABEL, DOC_KINDS, DOMAINS, EXPERIENCE_LEVELS, HANDLE_FIELDS, LANGUAGES, SKILLS, tagLabel, type ExperienceLevel, type TagCategory } from "@/lib/talent/taxonomy";
import type { TalentTag } from "@/lib/talent/types";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/form";
import { PageHeader, Panel, PersonChip, ProgressBar, StatCard, StatGrid, Table, Td, Th } from "@/components/workspace/ui";
import { TagChip } from "@/components/talent/tag-chip";

interface Person {
  freelancer: FreelancerProfile;
  row: AdminTalentRow | null;
  tags: TalentTag[];
  state: "confirmed" | "parsed" | "none";
}

const stateLabel = { confirmed: "Confirmed", parsed: "Awaiting confirmation", none: "No skills profile" } as const;
const stateTone = { confirmed: "forest", parsed: "gold", none: "muted" } as const;

export default function AdminTalentPage() {
  const { mode } = useApp();
  const { data, error } = useData(async (r) => {
    const [freelancers, tasks, talent] = await Promise.all([r.listFreelancers(), r.listTasks(), listAllTalent(mode).catch((e: Error) => e)]);
    return { freelancers, tasks, talent };
  }, [mode]);
  const [open, setOpen] = useState<Person | null>(null);

  const people = useMemo<Person[]>(() => {
    if (!data) return [];
    const rows = data.talent instanceof Error ? [] : data.talent;
    return data.freelancers.map((f) => {
      const row = rows.find((r) => (f.userId && r.profile.userId === f.userId) || r.profile.freelancerId === f.id) ?? null;
      if (row?.confirmedTags.length) return { freelancer: f, row, tags: row.confirmedTags, state: "confirmed" as const };
      if (row?.suggestedTags.length) return { freelancer: f, row, tags: row.suggestedTags, state: "parsed" as const };
      return { freelancer: f, row, tags: tagsFromProfileSkills(f, matchSkills), state: "none" as const };
    });
  }, [data]);

  if (error) return <Panel title="Couldn't load"><p className="text-sm text-terracotta">{error.message}</p></Panel>;
  if (!data) return <Skeleton className="h-[480px] w-full" />;
  const talentError = data.talent instanceof Error ? data.talent.message : null;

  return (
    <div>
      <PageHeader
        eyebrow="Talent"
        title="Skill tags & task matching"
        description="Tags come from each freelancer's resume, DigiLocker results, certificates and links, checked by the freelancer. Match by skills and domain to staff pods and tasks."
      />
      {talentError && <p className="mb-4 rounded-[6px] border border-terracotta/30 bg-terracotta/10 p-3 text-sm text-terracotta">{talentError}</p>}
      <StatGrid className="mb-6">
        <StatCard label="Confirmed profiles" value={people.filter((p) => p.state === "confirmed").length} hint="Freelancer checked their tags" tone="forest" />
        <StatCard label="Awaiting confirmation" value={people.filter((p) => p.state === "parsed").length} hint="Parsed, not yet reviewed" />
        <StatCard label="No skills profile" value={people.filter((p) => p.state === "none").length} hint="Matched on free-text skills only" />
        <StatCard label="Documents uploaded" value={people.reduce((n, p) => n + (p.row?.profile.documents.length ?? 0), 0)} />
      </StatGrid>
      <MatchPanel people={people} tasks={data.tasks} onOpen={setOpen} />
      <Directory people={people} onOpen={setOpen} />
      {open && <PersonDialog person={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function MatchPanel({ people, tasks, onOpen }: { people: Person[]; tasks: { id: string; title: string; description: string }[]; onOpen: (p: Person) => void }) {
  const [req, setReq] = useState<TaskRequirement>({ skills: [], domains: [], languages: [], role: null, minExperience: null, includeInactive: false });
  const [taskId, setTaskId] = useState("");
  const results = useMemo(() => {
    if (!req.skills.length && !req.domains.length) return [];
    const candidates: Candidate[] = people.map((p) => ({ freelancer: p.freelancer, tags: p.tags, confirmed: p.state === "confirmed" }));
    return rankFreelancers(req, candidates).slice(0, 15);
  }, [req, people]);

  function fromTask(id: string) {
    setTaskId(id);
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    const s = suggestRequirements(`${t.title}\n${t.description}`);
    setReq({ ...req, skills: s.skills, domains: s.domains });
    if (!s.skills.length) toast.message("No skills recognised in that task. Pick them below.");
  }
  const toggle = (key: "skills" | "domains" | "languages", id: string) => {
    const list = req[key] ?? [];
    setReq({ ...req, [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
  };

  return (
    <Panel className="mb-6" title="Find the right person for a task" description="Ranked by skill and domain fit, then languages, experience and track record, adjusted for availability. Location plays no part.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="xl:col-span-2">
          <Label htmlFor="m-task">Start from an existing task (optional)</Label>
          <Select id="m-task" value={taskId} onChange={(e) => fromTask(e.target.value)}>
            <option value="">Choose a task…</option>
            {tasks.slice(0, 200).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="m-role">Pod role</Label>
          <Select id="m-role" value={req.role ?? ""} onChange={(e) => setReq({ ...req, role: (e.target.value || null) as FreelancerRole | null })}>
            <option value="">Any role</option>
            {roleOrder.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="m-exp">Minimum experience</Label>
          <Select id="m-exp" value={req.minExperience ?? ""} onChange={(e) => setReq({ ...req, minExperience: (e.target.value || null) as ExperienceLevel | null })}>
            <option value="">Any</option>
            {EXPERIENCE_LEVELS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </Select>
        </div>
      </div>
      <PickList label="Skills needed" options={SKILLS} selected={req.skills} onToggle={(id) => toggle("skills", id)} />
      <PickList label="Domains" options={DOMAINS} selected={req.domains} onToggle={(id) => toggle("domains", id)} />
      <PickList label="Languages (optional)" options={[...LANGUAGES]} selected={req.languages ?? []} onToggle={(id) => toggle("languages", id)} />
      <label className="mt-3 flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" className="accent-forest" checked={Boolean(req.includeInactive)} onChange={(e) => setReq({ ...req, includeInactive: e.target.checked })} />
        Include freelancers who aren&apos;t active yet (applied or onboarding)
      </label>

      {(req.skills.length > 0 || req.domains.length > 0) && (
        <div className="mt-5">
          {results.length === 0 ? (
            <p className="text-sm text-muted">Nobody matches these filters.</p>
          ) : (
            <Table>
              <thead>
                <tr><Th>Freelancer</Th><Th>Score</Th><Th>Skills</Th><Th>Availability</Th></tr>
              </thead>
              <tbody>
                {results.map((r) => {
                  const p = people.find((x) => x.freelancer.id === r.freelancer.id)!;
                  return (
                    <tr key={r.freelancer.id} className="cursor-pointer hover:bg-forest/[0.02]" onClick={() => onOpen(p)}>
                      <Td><PersonChip initials={r.freelancer.initials} name={r.freelancer.name} sub={`${roleLabel[r.freelancer.role]} · ${stateLabel[p.state]}`} /></Td>
                      <Td className="w-40"><div className="flex items-center gap-2"><ProgressBar value={r.score} className="w-20" /><span className="tabular-nums">{r.score}</span></div></Td>
                      <Td>
                        <div className="flex flex-wrap gap-1">
                          {r.matchedSkills.map((s) => <Badge key={s} tone="forest">{tagLabel("skill", s)}</Badge>)}
                          {r.partialSkills.map((s) => <Badge key={s} tone="gold">~{tagLabel("skill", s)}</Badge>)}
                          {r.missingSkills.map((s) => <Badge key={s} tone="muted">no {tagLabel("skill", s)}</Badge>)}
                        </div>
                      </Td>
                      <Td className="capitalize">{r.freelancer.availability}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
          <p className="mt-2 text-xs text-muted">Green: has the skill. Amber (~): has a related skill in the same domain. Grey: missing. Tags the freelancer hasn&apos;t confirmed count for less.</p>
        </div>
      )}
    </Panel>
  );
}

function PickList({ label, options, selected, onToggle }: { label: string; options: { id: string; label: string }[]; selected: string[]; onToggle: (id: string) => void }) {
  const [adding, setAdding] = useState("");
  return (
    <div className="mt-4">
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {selected.map((id) => (
          <button key={id} type="button" onClick={() => onToggle(id)} className="rounded-full border border-forest/30 bg-forest/[0.06] px-2.5 py-1 text-xs font-medium text-forest">
            {options.find((o) => o.id === id)?.label ?? id} ×
          </button>
        ))}
        <Select aria-label={`Add ${label}`} value={adding} onChange={(e) => { if (e.target.value) onToggle(e.target.value); setAdding(""); }} className="h-8 w-auto text-xs">
          <option value="">+ Add</option>
          {options.filter((o) => !selected.includes(o.id)).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </Select>
      </div>
    </div>
  );
}

function Directory({ people, onOpen }: { people: Person[]; onOpen: (p: Person) => void }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<TagCategory>("skill");
  const [tag, setTag] = useState("");
  const [state, setState] = useState<"all" | Person["state"]>("all");
  const tagOptions = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of people) for (const t of p.tags) if (t.category === category) m.set(t.tag, t.label);
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [people, category]);
  const shown = people.filter(
    (p) =>
      (state === "all" || p.state === state) &&
      (!tag || p.tags.some((t) => t.category === category && t.tag === tag)) &&
      (!q || `${p.freelancer.name} ${p.freelancer.college} ${p.tags.map((t) => t.label).join(" ")}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <Panel title="Talent directory" description="Filter freelancers by any tag. Click a row for evidence, documents and verification.">
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input aria-label="Search" placeholder="Search name, college or tag" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 w-64 pl-9 text-sm" />
        </div>
        <Select aria-label="Tag category" value={category} onChange={(e) => { setCategory(e.target.value as TagCategory); setTag(""); }} className="h-9 w-auto text-sm">
          {(Object.keys(CATEGORY_LABEL) as TagCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </Select>
        <Select aria-label="Tag" value={tag} onChange={(e) => setTag(e.target.value)} className="h-9 w-auto min-w-44 text-sm">
          <option value="">Any {CATEGORY_LABEL[category].toLowerCase()}</option>
          {tagOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </Select>
        <Select aria-label="Profile state" value={state} onChange={(e) => setState(e.target.value as typeof state)} className="h-9 w-auto text-sm">
          <option value="all">Any profile state</option>
          {Object.entries(stateLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </div>
      <Table>
        <thead>
          <tr><Th>Freelancer</Th><Th>Profile</Th><Th>Top tags</Th><Th>Docs</Th></tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.freelancer.id} className="cursor-pointer hover:bg-forest/[0.02]" onClick={() => onOpen(p)}>
              <Td><PersonChip initials={p.freelancer.initials} name={p.freelancer.name} sub={`${roleLabel[p.freelancer.role]}${p.freelancer.college ? ` · ${p.freelancer.college}` : ""}`} /></Td>
              <Td><Badge tone={stateTone[p.state]}>{stateLabel[p.state]}</Badge></Td>
              <Td>
                <div className="flex max-w-xl flex-wrap gap-1">
                  {p.tags.filter((t) => t.category === "skill" || t.category === "domain").slice(0, 6).map((t) => <TagChip key={t.category + t.tag} tag={t} />)}
                </div>
              </Td>
              <Td className="tabular-nums">{p.row?.profile.documents.length ?? 0}</Td>
            </tr>
          ))}
          {!shown.length && <tr><Td colSpan={4} className="py-8 text-center text-muted">No one matches.</Td></tr>}
        </tbody>
      </Table>
    </Panel>
  );
}

function PersonDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const { mode } = useApp();
  const [tags, setTags] = useState(person.tags);
  const f = person.freelancer;
  const prof = person.row?.profile;
  const x = prof?.extraction;

  async function toggleVerify(t: TalentTag) {
    if (mode === "demo" || person.state !== "confirmed" || !prof) {
      toast.message("You can verify tags once the freelancer has confirmed them (Supabase mode).");
      return;
    }
    try {
      await setTagVerified(prof.userId, t, !t.adminVerified);
      setTags(tags.map((y) => (y === t ? { ...y, adminVerified: !t.adminVerified } : y)));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update");
    }
  }
  async function openDoc(path: string) {
    try {
      window.open(await talentDocumentUrl(path), "_blank", "noopener");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't open");
    }
  }

  return (
    <Dialog open onClose={onClose} title={f.name} description={`${roleLabel[f.role]} · ${stateLabel[person.state]}`} side="right">
      <div className="space-y-5 text-sm">
        {x?.headline && <p className="font-display text-lg text-forest">{x.headline}</p>}
        {x?.summary && <p className="text-muted">{x.summary}</p>}
        {x?.warnings?.length ? <ul className="list-disc space-y-1 pl-5 text-terracotta">{x.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul> : null}
        {person.state === "none" && <p className="text-muted">No skills profile yet. These tags are guessed from the skills typed in their application.</p>}

        <div>
          <p className="mb-2 text-xs text-muted">Click a tag to mark it verified after you&apos;ve checked the document. <BadgeCheck className="inline h-3.5 w-3.5 text-forest" /> = verified.</p>
          {groupTags(tags).map((g) => (
            <div key={g.category} className="mb-3">
              <p className="eyebrow mb-1.5 text-muted">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">{g.tags.map((t) => <TagChip key={t.category + t.tag} tag={t} onClick={() => toggleVerify(t)} />)}</div>
            </div>
          ))}
        </div>

        {x?.education?.length ? (
          <div>
            <p className="eyebrow mb-1.5 text-muted">Education</p>
            <ul className="space-y-1">{x.education.map((e, i) => <li key={i}>{tagLabel("education", e.level)}{[e.program, e.institution || e.boardOrUniversity, e.year, e.score].filter(Boolean).map((s) => ` · ${s}`).join("")}</li>)}</ul>
          </div>
        ) : null}
        {x?.achievements?.length ? (
          <div>
            <p className="eyebrow mb-1.5 text-muted">Achievements</p>
            <ul className="space-y-1">{x.achievements.map((a, i) => <li key={i}>{a.title}{a.year ? ` (${a.year})` : ""}</li>)}</ul>
          </div>
        ) : null}

        {prof?.documents.length ? (
          <div>
            <p className="eyebrow mb-1.5 text-muted">Documents (private)</p>
            <ul className="space-y-1.5">
              {prof.documents.map((d) => (
                <li key={d.id} className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted" />
                  <span className="flex-1 truncate">{d.fileName}</span>
                  <Badge tone="muted">{DOC_KINDS.find((k) => k.id === d.kind)?.label.split(" (")[0]}</Badge>
                  {d.storagePath && <Button size="sm" variant="ghost" onClick={() => openDoc(d.storagePath!)}><ExternalLink className="h-4 w-4" /> Open</Button>}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-muted">Links expire after 10 minutes.</p>
          </div>
        ) : null}

        {prof && Object.values(prof.handles).some(Boolean) ? (
          <div>
            <p className="eyebrow mb-1.5 text-muted">Links (as typed by the freelancer)</p>
            <ul className="space-y-1">
              {HANDLE_FIELDS.filter((h) => prof.handles[h.id]).map((h) => {
                const v = prof.handles[h.id]!;
                return (
                  <li key={h.id}>
                    <span className="text-muted">{h.label}: </span>
                    {/^https:\/\//i.test(v) ? <a href={v} target="_blank" rel="noopener noreferrer nofollow" className="text-forest underline">{v}</a> : v}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
        {prof?.parser && <p className="flex items-center gap-1.5 text-xs text-muted"><Sparkles className="h-3.5 w-3.5" /> Parsed by {parserLabel(prof.parser, prof.parserModel)}{prof.confirmedAt ? `, confirmed ${new Date(prof.confirmedAt).toLocaleDateString("en-IN")}` : ""}</p>}
      </div>
    </Dialog>
  );
}
