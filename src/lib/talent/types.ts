import type { AchievementCategory, DocKind, EducationLevel, ExperienceLevel, HandleId, TagCategory } from "./taxonomy";

export type Handles = Partial<Record<HandleId, string>>;

export type ParserName = "groq" | "openrouter" | "claude" | "rules";

/** What the parser extracts from all documents, handles and pasted text together. */
export interface TalentExtraction {
  headline: string;
  summary: string;
  skills: { id: string; confidence: number; evidence: string }[];
  otherSkills: { name: string; confidence: number; evidence: string }[];
  domains: { id: string; confidence: number; evidence: string }[];
  languages: { id: string; proficiency: "basic" | "conversational" | "fluent" | "native"; evidence: string }[];
  education: { level: EducationLevel; institution: string; program: string; boardOrUniversity: string; year: string; score: string }[];
  achievements: { title: string; category: AchievementCategory; year: string; evidence: string }[];
  experience: { title: string; organisation: string; duration: string; kind: "internship" | "job" | "freelance" | "volunteer" | "project" }[];
  experienceLevel: ExperienceLevel;
  experienceReason: string;
  documents: { fileName: string; detectedType: DocKind | "id_document"; issuer: string; note: string }[];
  warnings: string[];
}

export type TagSource = "ai" | "rules" | "self" | "admin";

export interface TalentTag {
  category: TagCategory;
  /** taxonomy id, or "other:<slug>" for a skill outside the taxonomy */
  tag: string;
  label: string;
  /** 0..1 */
  confidence: number;
  source: TagSource;
  evidence?: string;
  adminVerified?: boolean;
}

export interface TalentDocument {
  id: string;
  kind: DocKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string | null;
  createdAt: string;
}

export type TalentStatus = "draft" | "parsed" | "confirmed";

export interface TalentProfile {
  userId: string;
  freelancerId: string | null;
  handles: Handles;
  pastedText: string;
  extraction: TalentExtraction | null;
  parser: ParserName | null;
  parserModel?: string | null;
  status: TalentStatus;
  parsedAt: string | null;
  confirmedAt: string | null;
  tags: TalentTag[];
  documents: TalentDocument[];
}

export interface ParseResponse {
  profile: TalentProfile;
  parser: ParserName;
  notes: string[];
}
