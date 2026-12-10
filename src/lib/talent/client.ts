"use client";

import { getSupabase } from "@/lib/supabase/client";
import type { DataMode } from "@/lib/data/repository";
import type { DocKind, TagCategory } from "./taxonomy";
import type { Handles, ParseResponse, TalentDocument, TalentProfile, TalentTag } from "./types";

const DEMO_KEY = "swakriti:talent:v1";
const BUCKET = "talent-documents";

function demoAll(): Record<string, TalentProfile> {
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function demoSave(p: TalentProfile) {
  localStorage.setItem(DEMO_KEY, JSON.stringify({ ...demoAll(), [p.userId]: p }));
}

type Row = Record<string, unknown>;
const mapTag = (t: Row): TalentTag => ({
  category: t.category as TagCategory,
  tag: String(t.tag),
  label: String(t.label),
  confidence: Number(t.confidence),
  source: t.source as TalentTag["source"],
  evidence: (t.evidence as string) || undefined,
  adminVerified: Boolean(t.admin_verified),
});
const mapDoc = (d: Row): TalentDocument => ({
  id: String(d.id),
  kind: d.kind as DocKind,
  fileName: String(d.file_name),
  mimeType: String(d.mime_type),
  sizeBytes: Number(d.size_bytes),
  storagePath: (d.storage_path as string) ?? null,
  createdAt: String(d.created_at),
});

/** Profile row + confirmed tags + documents. `tags` is what the person confirmed; `suggested` is the latest parse. */
export interface LoadedTalent {
  profile: TalentProfile | null;
  confirmedTags: TalentTag[];
  suggestedTags: TalentTag[];
}

function buildProfile(p: Row, confirmed: TalentTag[], docs: TalentDocument[]): TalentProfile {
  return {
    userId: String(p.user_id),
    freelancerId: (p.freelancer_id as string) ?? null,
    handles: (p.handles as Handles) ?? {},
    pastedText: String(p.pasted_text ?? ""),
    extraction: (p.extraction as TalentProfile["extraction"]) ?? null,
    parser: (p.parser as TalentProfile["parser"]) ?? null,
    parserModel: (p.parser_model as string) ?? null,
    status: p.status as TalentProfile["status"],
    parsedAt: (p.parsed_at as string) ?? null,
    confirmedAt: (p.confirmed_at as string) ?? null,
    tags: confirmed,
    documents: docs,
  };
}

export async function loadMyTalent(mode: DataMode, userId: string): Promise<LoadedTalent> {
  if (mode === "demo") {
    const p = demoAll()[userId] ?? null;
    return { profile: p, confirmedTags: p?.status === "confirmed" ? p.tags : [], suggestedTags: p?.tags ?? [] };
  }
  const db = getSupabase();
  const [{ data: p, error }, { data: tags }, { data: docs }] = await Promise.all([
    db.from("talent_profiles").select("*").eq("user_id", userId).maybeSingle(),
    db.from("talent_tags").select("*").eq("user_id", userId),
    db.from("talent_documents").select("*").eq("user_id", userId).order("created_at"),
  ]);
  if (error) throw new Error(error.message.includes("does not exist") ? "The talent tables aren't set up yet. Run supabase-0005-talent.sql in Supabase." : error.message);
  const confirmed = (tags ?? []).map(mapTag);
  const documents = (docs ?? []).map(mapDoc);
  if (!p) return { profile: documents.length ? buildProfile({ user_id: userId, status: "draft" }, [], documents) : null, confirmedTags: [], suggestedTags: [] };
  return { profile: buildProfile(p, confirmed, documents), confirmedTags: confirmed, suggestedTags: ((p.suggested_tags as TalentTag[]) ?? []) };
}

export async function runParser(input: { files: { file: File; kind: DocKind }[]; handles: Handles; pastedText: string }): Promise<ParseResponse> {
  const fd = new FormData();
  for (const f of input.files) {
    fd.append("files", f.file);
    fd.append("kinds", f.kind);
  }
  fd.append("handles", JSON.stringify(input.handles));
  fd.append("pastedText", input.pastedText);
  const res = await fetch("/api/talent/parse", { method: "POST", body: fd });
  const json = await res.json().catch(() => ({ error: `Parser error (${res.status})` }));
  if (!res.ok) throw new Error(json.error ?? `Parser error (${res.status})`);
  return json as ParseResponse;
}

export async function confirmTalent(mode: DataMode, profile: TalentProfile, tags: TalentTag[]) {
  if (mode === "demo") {
    demoSave({ ...profile, tags, status: "confirmed", confirmedAt: new Date().toISOString() });
    return;
  }
  const db = getSupabase();
  await db.from("talent_profiles").upsert({ user_id: profile.userId, handles: profile.handles, pasted_text: profile.pastedText }, { onConflict: "user_id" });
  const { error } = await db.rpc("confirm_talent_profile", {
    p_tags: tags.map((t) => ({ category: t.category, tag: t.tag, label: t.label, confidence: t.confidence, source: t.source, evidence: t.evidence ?? "" })),
  });
  if (error) throw new Error(error.message);
}

/** Demo mode keeps the parse result locally until it's confirmed. */
export function saveDemoDraft(profile: TalentProfile) {
  demoSave(profile);
}

export async function deleteTalentDocument(mode: DataMode, doc: TalentDocument) {
  if (mode === "demo") return;
  const db = getSupabase();
  if (doc.storagePath) await db.storage.from(BUCKET).remove([doc.storagePath]);
  const { error } = await db.from("talent_documents").delete().eq("id", doc.id);
  if (error) throw new Error(error.message);
}

/** Short-lived (10 minute) link to a private document. Owner or admin only (storage RLS). */
export async function talentDocumentUrl(path: string) {
  const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUrl(path, 600);
  if (error || !data) throw new Error(error?.message ?? "Couldn't open the document");
  return data.signedUrl;
}

export interface AdminTalentRow {
  profile: TalentProfile;
  confirmedTags: TalentTag[];
  suggestedTags: TalentTag[];
}

/** Admin: every talent profile (RLS lets admins read all rows). */
export async function listAllTalent(mode: DataMode): Promise<AdminTalentRow[]> {
  if (mode === "demo") {
    return Object.values(demoAll()).map((p) => ({ profile: p, confirmedTags: p.status === "confirmed" ? p.tags : [], suggestedTags: p.tags }));
  }
  const db = getSupabase();
  const [{ data: profiles, error }, { data: tags }, { data: docs }] = await Promise.all([
    db.from("talent_profiles").select("*"),
    db.from("talent_tags").select("*"),
    db.from("talent_documents").select("*").order("created_at"),
  ]);
  if (error) throw new Error(error.message.includes("does not exist") ? "The talent tables aren't set up yet. Run supabase-0005-talent.sql in Supabase." : error.message);
  return (profiles ?? []).map((p) => {
    const confirmed = (tags ?? []).filter((t) => t.user_id === p.user_id).map(mapTag);
    const documents = (docs ?? []).filter((d) => d.user_id === p.user_id).map(mapDoc);
    return { profile: buildProfile(p, confirmed, documents), confirmedTags: confirmed, suggestedTags: (p.suggested_tags as TalentTag[]) ?? [] };
  });
}

export async function setTagVerified(userId: string, tag: TalentTag, verified: boolean) {
  const { error } = await getSupabase().rpc("verify_talent_tag", { p_user_id: userId, p_category: tag.category, p_tag: tag.tag, p_verified: verified });
  if (error) throw new Error(error.message);
}
