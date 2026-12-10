import { CATEGORY_LABEL, DOMAINS, SKILLS, slugify, tagLabel, type TagCategory } from "./taxonomy";
import type { TagSource, TalentExtraction, TalentTag } from "./types";

const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0.5));
const PROFICIENCY_CONF = { basic: 0.5, conversational: 0.7, fluent: 0.85, native: 0.95 } as const;
const EDU_RANK = ["school_10", "school_12", "diploma", "undergrad_pursuing", "undergrad", "postgrad_pursuing", "postgrad"];

/** Turn a parser extraction into a flat, de-duplicated tag list. */
export function tagsFromExtraction(x: TalentExtraction, source: TagSource): TalentTag[] {
  const out = new Map<string, TalentTag>();
  const add = (category: TagCategory, tag: string, confidence: number, evidence?: string, label?: string) => {
    const key = `${category}:${tag}`;
    const prev = out.get(key);
    const conf = clamp(confidence);
    if (!prev || prev.confidence < conf) out.set(key, { category, tag, label: label ?? tagLabel(category, tag), confidence: conf, source, evidence: evidence?.slice(0, 280) });
  };
  for (const s of x.skills) if (SKILLS.some((k) => k.id === s.id)) add("skill", s.id, s.confidence, s.evidence);
  for (const s of x.otherSkills) {
    const slug = slugify(s.name);
    if (slug) add("skill", `other:${slug}`, s.confidence, s.evidence, s.name.slice(0, 60));
  }
  for (const d of x.domains) if (DOMAINS.some((k) => k.id === d.id)) add("domain", d.id, d.confidence, d.evidence);
  for (const l of x.languages) add("language", l.id, PROFICIENCY_CONF[l.proficiency] ?? 0.6, l.evidence);
  // Keep only the highest education level as a tag; the full list stays in the extraction.
  const topEdu = [...x.education].sort((a, b) => EDU_RANK.indexOf(b.level) - EDU_RANK.indexOf(a.level))[0];
  if (topEdu) add("education", topEdu.level, source === "rules" ? 0.6 : 0.85, [topEdu.program, topEdu.institution, topEdu.year].filter(Boolean).join(", "));
  const achCats = new Map<string, string[]>();
  for (const a of x.achievements) achCats.set(a.category, [...(achCats.get(a.category) ?? []), a.title]);
  for (const [cat, titles] of achCats) add("achievement", cat, source === "rules" ? 0.5 : 0.8, titles.slice(0, 3).join("; "));
  add("experience", x.experienceLevel, source === "rules" ? 0.55 : 0.8, x.experienceReason);
  return [...out.values()].sort((a, b) => categoryOrder(a.category) - categoryOrder(b.category) || b.confidence - a.confidence);
}

const ORDER = Object.keys(CATEGORY_LABEL) as TagCategory[];
export const categoryOrder = (c: TagCategory) => ORDER.indexOf(c);

export function groupTags(tags: TalentTag[]) {
  return ORDER.map((category) => ({ category, label: CATEGORY_LABEL[category], tags: tags.filter((t) => t.category === category) })).filter((g) => g.tags.length);
}

export const confidenceLabel = (c: number) => (c >= 0.8 ? "High" : c >= 0.6 ? "Medium" : "Low");

export const parserLabel = (p: string | null | undefined, model?: string | null) =>
  p === "groq" ? `the AI parser (Groq${model ? `, ${model}` : ""})` : p === "openrouter" ? `the AI parser (OpenRouter${model ? `, ${model}` : ""})` : p === "claude" ? "the AI parser (Claude)" : "keyword rules";
