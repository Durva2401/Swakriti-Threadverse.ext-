/**
 * Rule-based extractor: keyword matching against the taxonomy. Used when no
 * Anthropic API key is configured (and in demo mode), and to suggest the
 * skills a task needs from its title and description. It is deliberately
 * conservative: confidence never goes above 0.7.
 */
import { DOMAINS, LANGUAGES, SKILLS, type AchievementCategory, type DomainId, type EducationLevel, type ExperienceLevel } from "./taxonomy";
import type { TalentExtraction } from "./types";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const wordRe = (phrase: string) => new RegExp(`(^|[^a-z0-9])${escape(phrase)}([^a-z0-9]|$)`, "i");
const aliasRes = SKILLS.map((s) => ({ skill: s, res: [s.label.toLowerCase(), ...s.aliases].map(wordRe) }));

function snippet(text: string, re: RegExp) {
  const m = re.exec(text);
  if (!m) return "";
  const start = Math.max(0, m.index - 40);
  return text.slice(start, m.index + m[0].length + 40).replace(/\s+/g, " ").trim();
}

/** Skills and domains mentioned in a piece of text (also used for task requirements). */
export function matchSkills(text: string) {
  const skills: { id: string; confidence: number; evidence: string }[] = [];
  for (const { skill, res } of aliasRes) {
    const hits = res.filter((r) => r.test(text));
    if (hits.length) skills.push({ id: skill.id, confidence: Math.min(0.7, 0.45 + 0.1 * hits.length), evidence: snippet(text, hits[0]) });
  }
  const domainScore = new Map<DomainId, number>();
  for (const s of skills) {
    const d = SKILLS.find((x) => x.id === s.id)!.domain;
    domainScore.set(d, Math.min(0.7, (domainScore.get(d) ?? 0.3) + 0.15));
  }
  const domains = [...domainScore.entries()].map(([id, confidence]) => ({
    id,
    confidence,
    evidence: `Based on ${skills.filter((s) => SKILLS.find((x) => x.id === s.id)!.domain === id).length} related skill(s)`,
  }));
  return { skills, domains };
}

const EDU_RULES: { level: EducationLevel; re: RegExp }[] = [
  { level: "postgrad", re: /\b(m\.?\s?com|mba|m\.?\s?sc|m\.?\s?a\b|m\.?\s?tech|pgdm|master'?s)\b/i },
  { level: "undergrad", re: /\b(b\.?\s?com|bba|b\.?\s?sc|b\.?\s?a\b|b\.?\s?tech|b\.?\s?e\b|bca|b\.?\s?des|bachelor'?s|graduat)/i },
  { level: "diploma", re: /\bdiploma\b/i },
  { level: "school_12", re: /\b(class\s?xii|class\s?12|12th|hsc|higher secondary|senior secondary)\b/i },
  { level: "school_10", re: /\b(class\s?x\b|class\s?10|10th|ssc|secondary school certificate)\b/i },
];

const ACH_RULES: { category: AchievementCategory; re: RegExp }[] = [
  { category: "competition", re: /\b(winner|won|first prize|1st prize|runner[- ]up|finalist|hackathon|rank(ed)? \d+)\b/i },
  { category: "academic", re: /\b(scholarship|merit|topper|distinction|gold medal|dean'?s list)\b/i },
  { category: "certification", re: /\b(certified|certificate|certification|course completed|coursera|udemy|nptel|google digital garage)\b/i },
  { category: "leadership", re: /\b(president|captain|head of|lead(er)?|secretary|coordinator)\b/i },
  { category: "volunteering", re: /\b(nss|ncc|volunteer(ed)?|ngo)\b/i },
  { category: "sports", re: /\b(cricket|football|athletics|chess|kabaddi|badminton|state level|national level)\b/i },
  { category: "arts_culture", re: /\b(garba|dance|music|theatre|drama|painting|exhibition)\b/i },
];

export function rulesExtract(text: string, fileNames: string[] = []): TalentExtraction {
  const { skills, domains } = matchSkills(text);
  const languages = LANGUAGES.filter((l) => wordRe(l.label.toLowerCase()).test(text)).map((l) => ({
    id: l.id,
    proficiency: "conversational" as const,
    evidence: snippet(text, wordRe(l.label.toLowerCase())),
  }));
  const education = EDU_RULES.filter((r) => r.re.test(text)).map((r) => ({
    level: (/pursuing|ongoing|currently|expected|present/i.test(snippet(text, r.re)) && (r.level === "undergrad" || r.level === "postgrad")
      ? `${r.level}_pursuing`
      : r.level) as EducationLevel,
    institution: "",
    program: snippet(text, r.re).slice(0, 80),
    boardOrUniversity: "",
    year: "",
    score: "",
  }));
  const lines = text.split(/\n+/).map((l) => l.trim()).filter((l) => l.length > 6 && l.length < 220);
  const achievements: TalentExtraction["achievements"] = [];
  for (const line of lines) {
    const rule = ACH_RULES.find((r) => r.re.test(line));
    if (rule && achievements.length < 12) achievements.push({ title: line.slice(0, 140), category: rule.category, year: line.match(/\b(19|20)\d{2}\b/)?.[0] ?? "", evidence: line.slice(0, 140) });
  }
  const internships = (text.match(/\bintern(ship)?s?\b/gi) ?? []).length;
  const years = Math.max(0, ...[...text.matchAll(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:work\s+)?experience/gi)].map((m) => parseFloat(m[1])));
  const experienceLevel: ExperienceLevel = years >= 1 ? "experienced" : internships > 0 || /\bfreelanc/i.test(text) ? "some_experience" : "fresher";
  return {
    headline: "",
    summary: "",
    skills,
    otherSkills: [],
    domains: domains.length ? domains : [],
    languages,
    education,
    achievements,
    experience: [],
    experienceLevel,
    experienceReason: years >= 1 ? `Mentions ${years} year(s) of experience` : internships ? `Mentions internships (${internships})` : "No work experience found in the text",
    documents: fileNames.map((f) => ({ fileName: f, detectedType: "other" as const, issuer: "", note: "" })),
    warnings: ["Parsed with keyword rules, not the AI parser. Please review and add anything missing."],
  };
}

/** Suggest requirements for a task from its title and description. */
export function suggestRequirements(text: string) {
  const { skills, domains } = matchSkills(text);
  const domainIds = new Set<DomainId>(domains.map((d) => d.id as DomainId));
  return { skills: skills.map((s) => s.id), domains: [...domainIds].filter((d) => DOMAINS.some((x) => x.id === d)) };
}
