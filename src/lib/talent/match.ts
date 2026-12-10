/**
 * Skill-based matching: ranks freelancers for a task by how well their tags
 * cover the skills and domains the task needs. Distance plays no part.
 *
 * score (0-100) = 60% skill coverage + 25% domain fit + 10% languages/experience + 5% track record,
 * then scaled by availability (available 1.0, limited 0.85, full 0.4).
 */
import type { FreelancerProfile, FreelancerRole } from "@/lib/types";
import { DOMAINS, EXPERIENCE_LEVELS, getSkill, type ExperienceLevel } from "./taxonomy";
import type { TalentTag } from "./types";

export interface TaskRequirement {
  skills: string[];
  domains: string[];
  languages?: string[];
  role?: FreelancerRole | null;
  minExperience?: ExperienceLevel | null;
  /** include freelancers who are not active yet (applied / onboarding) */
  includeInactive?: boolean;
}

export interface Candidate {
  freelancer: FreelancerProfile;
  tags: TalentTag[];
  confirmed: boolean;
}

export interface MatchResult {
  freelancer: FreelancerProfile;
  score: number;
  matchedSkills: string[];
  partialSkills: string[];
  missingSkills: string[];
  domainFit: number;
  confirmed: boolean;
}

const AVAIL = { available: 1, limited: 0.85, full: 0.4 } as const;
const expRank = (e?: string | null) => EXPERIENCE_LEVELS.findIndex((x) => x.id === e);

function tagWeight(t: TalentTag, confirmed: boolean) {
  const trust = t.adminVerified ? 1 : confirmed ? 0.9 : 0.75;
  return t.confidence * trust;
}

export function rankFreelancers(req: TaskRequirement, candidates: Candidate[]): MatchResult[] {
  const results: MatchResult[] = [];
  for (const c of candidates) {
    const f = c.freelancer;
    if (!req.includeInactive && f.status !== "active") continue;
    if (req.role && f.role !== req.role) continue;

    // Free-text skills on the freelancer profile count as self-declared tags.
    const tags = [...c.tags];
    const skillTags = tags.filter((t) => t.category === "skill");

    // Skills
    let skillSum = 0;
    const matched: string[] = [];
    const partial: string[] = [];
    const missing: string[] = [];
    for (const s of req.skills) {
      const exact = skillTags.find((t) => t.tag === s);
      if (exact) {
        skillSum += tagWeight(exact, c.confirmed);
        matched.push(s);
        continue;
      }
      const domain = getSkill(s)?.domain;
      const related = skillTags.filter((t) => getSkill(t.tag)?.domain === domain);
      if (domain && related.length) {
        skillSum += 0.3 * Math.max(...related.map((t) => tagWeight(t, c.confirmed)));
        partial.push(s);
      } else missing.push(s);
    }
    const skillScore = req.skills.length ? skillSum / req.skills.length : 0;

    // Domains: explicit domain tags, else implied by skills in that domain, else the freelancer's pod role.
    const wantedDomains = req.domains.length ? req.domains : [...new Set(req.skills.map((s) => getSkill(s)?.domain).filter(Boolean) as string[])];
    let domainFit = 0;
    for (const d of wantedDomains) {
      const tag = tags.find((t) => t.category === "domain" && t.tag === d);
      const implied = skillTags.some((t) => getSkill(t.tag)?.domain === d) ? 0.6 : 0;
      const byRole = DOMAINS.find((x) => x.id === d)?.roles.includes(f.role) ? 0.4 : 0;
      domainFit = Math.max(domainFit, tag ? tagWeight(tag, c.confirmed) : 0, implied, byRole);
    }
    if (!wantedDomains.length) domainFit = 0.5;

    // Languages and experience
    let extra = 0.5;
    if (req.languages?.length) {
      const have = req.languages.filter((l) => tags.some((t) => t.category === "language" && t.tag === l)).length;
      extra = have / req.languages.length;
    }
    const exp = tags.find((t) => t.category === "experience")?.tag;
    if (req.minExperience && expRank(exp) < expRank(req.minExperience)) extra *= 0.4;
    else if (exp === "experienced") extra = Math.min(1, extra + 0.25);

    const track = Math.min(1, (f.rating || 0) / 5) * 0.7 + Math.min(1, (f.completedTasks || 0) / 20) * 0.3;
    const base = 0.6 * skillScore + 0.25 * domainFit + 0.1 * extra + 0.05 * track;
    const score = Math.round(100 * base * AVAIL[f.availability]);
    results.push({ freelancer: f, score, matchedSkills: matched, partialSkills: partial, missingSkills: missing, domainFit, confirmed: c.confirmed });
  }
  return results.sort((a, b) => b.score - a.score || b.matchedSkills.length - a.matchedSkills.length);
}

/** Fallback tags for freelancers who haven't used the parser: their free-text profile skills. */
export function tagsFromProfileSkills(f: FreelancerProfile, match: (text: string) => { skills: { id: string; confidence: number }[] }): TalentTag[] {
  const { skills } = match([...(f.skills ?? []), f.bio ?? ""].join("\n"));
  return skills.map((s) => ({ category: "skill", tag: s.id, label: getSkill(s.id)?.label ?? s.id, confidence: Math.min(0.6, s.confidence), source: "self" }));
}
