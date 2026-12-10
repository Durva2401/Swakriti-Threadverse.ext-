import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { aiConfig, extractTalent, type IncomingFile } from "@/lib/server/talent-extract";
import { tagsFromExtraction } from "@/lib/talent/tags";
import { DOC_KINDS, HANDLE_FIELDS, type DocKind } from "@/lib/talent/taxonomy";
import type { Handles, ParseResponse, TalentDocument, TalentProfile } from "@/lib/talent/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const ALLOWED = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
]);
const MAX_FILE = 8 * 1024 * 1024;
const MAX_TOTAL = 24 * 1024 * 1024;
const MAX_DOCS = 10;
const BUCKET = "talent-documents";

const supabaseOn = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

function cleanHandles(raw: unknown): Handles {
  const out: Handles = {};
  if (!raw || typeof raw !== "object") return out;
  for (const h of HANDLE_FIELDS) {
    const v = (raw as Record<string, unknown>)[h.id];
    if (typeof v === "string" && v.trim()) out[h.id] = v.trim().slice(0, 200);
  }
  return out;
}

const safeName = (n: string) => n.replace(/[^\w.\-]+/g, "_").slice(-80) || "file";

/**
 * Parse a freelancer's documents, handles and pasted text into suggested tags.
 * multipart/form-data: files (File, repeatable), kinds (DocKind per file, same order),
 * handles (JSON), pastedText (string).
 * With Supabase: requires sign-in, stores files in the private bucket, re-reads documents
 * uploaded earlier, and saves the result as the person's (unconfirmed) talent profile.
 * Without Supabase (demo): keyword rules only, nothing is stored.
 */
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Upload was too large or malformed (max 8 MB per file)." }, { status: 400 });
  }
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const kinds = form.getAll("kinds").map(String);
  let handles: Handles = {};
  try {
    handles = cleanHandles(JSON.parse(String(form.get("handles") ?? "{}") || "{}"));
  } catch {
    // ignore malformed handles
  }
  const pastedText = String(form.get("pastedText") ?? "").slice(0, 15000);

  if (files.length > 6) return NextResponse.json({ error: "Upload at most 6 files at a time." }, { status: 400 });
  for (const f of files) {
    if (!ALLOWED.has(f.type)) return NextResponse.json({ error: `${f.name}: use PDF, Word (.docx), JPG, PNG or WebP.` }, { status: 400 });
    if (f.size > MAX_FILE) return NextResponse.json({ error: `${f.name} is over 8 MB.` }, { status: 400 });
  }
  const incoming: IncomingFile[] = await Promise.all(
    files.map(async (f, i) => ({
      name: f.name,
      mime: f.type,
      kind: DOC_KINDS.some((k) => k.id === kinds[i]) ? kinds[i] : "other",
      bytes: Buffer.from(await f.arrayBuffer()),
    })),
  );

  // ---------------------------------------------------------------- demo mode
  if (!supabaseOn()) {
    if (!incoming.length && !pastedText.trim()) return NextResponse.json({ error: "Add a file or paste some text first." }, { status: 400 });
    const { extraction, parser, notes } = await extractTalent({ files: incoming, handles, pastedText, useAI: false });
    notes.push("Demo mode: files are read (with OCR for scans) but not saved, and the AI parser is off. Connect Supabase to use it.");
    const now = new Date().toISOString();
    const profile: TalentProfile = {
      userId: "demo",
      freelancerId: null,
      handles,
      pastedText,
      extraction,
      parser,
      status: "parsed",
      parsedAt: now,
      confirmedAt: null,
      tags: tagsFromExtraction(extraction, parser === "rules" ? "rules" : "ai"),
      documents: incoming.map((f, i) => ({ id: `demo-${i}`, kind: f.kind as DocKind, fileName: f.name, mimeType: f.mime, sizeBytes: f.bytes.length, storagePath: null, createdAt: now })),
    };
    return NextResponse.json({ profile, parser, notes } satisfies ParseResponse);
  }

  // ------------------------------------------------------------ supabase mode
  const supabase = await getServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const { data: existingDocs } = await supabase.from("talent_documents").select("*").eq("user_id", uid).order("created_at");
  const prior = existingDocs ?? [];
  if (prior.length + incoming.length > MAX_DOCS) {
    return NextResponse.json({ error: `You can keep up to ${MAX_DOCS} documents. Remove one before adding more.` }, { status: 400 });
  }
  if (!incoming.length && !prior.length && !pastedText.trim() && !Object.keys(handles).length) {
    return NextResponse.json({ error: "Add a file, a handle or some pasted text first." }, { status: 400 });
  }

  const { error: limitErr } = await supabase.rpc("begin_talent_parse");
  if (limitErr) return NextResponse.json({ error: limitErr.message }, { status: 429 });

  // Store new files privately under <uid>/
  for (const f of incoming) {
    const path = `${uid}/${crypto.randomUUID()}-${safeName(f.name)}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, f.bytes, { contentType: f.mime, upsert: false });
    if (upErr) return NextResponse.json({ error: `Couldn't store ${f.name}: ${upErr.message}` }, { status: 500 });
    const { error: rowErr } = await supabase
      .from("talent_documents")
      .insert({ user_id: uid, kind: f.kind, file_name: f.name, mime_type: f.mime, size_bytes: f.bytes.length, storage_path: path });
    if (rowErr) return NextResponse.json({ error: rowErr.message }, { status: 500 });
  }

  // Re-read documents uploaded earlier so the profile always covers everything.
  let total = incoming.reduce((n, f) => n + f.bytes.length, 0);
  const notes: string[] = [];
  const earlier: IncomingFile[] = [];
  for (const d of prior) {
    if (!d.storage_path || total + d.size_bytes > MAX_TOTAL) {
      if (d.storage_path) notes.push(`Skipped ${d.file_name} this time (too much to read at once).`);
      continue;
    }
    const { data: blob } = await supabase.storage.from(BUCKET).download(d.storage_path);
    if (!blob) continue;
    total += d.size_bytes;
    earlier.push({ name: d.file_name, mime: d.mime_type, kind: d.kind, bytes: Buffer.from(await blob.arrayBuffer()) });
  }

  let result;
  try {
    result = await extractTalent({ files: [...earlier, ...incoming], handles, pastedText, useAI: true });
  } catch (e) {
    return NextResponse.json({ error: `The parser failed: ${e instanceof Error ? e.message : "unknown error"}` }, { status: 502 });
  }
  const { extraction, parser, model } = result;
  notes.push(...result.notes);
  const cfg = aiConfig();
  if (cfg.provider === "rules" || !cfg.keyPresent) notes.push("No AI key is set on the server (GROQ_API_KEY or OPENROUTER_API_KEY), so keyword rules were used. Check /setup.");

  const suggested = tagsFromExtraction(extraction, parser === "rules" ? "rules" : "ai");
  const now = new Date().toISOString();
  const { data: saved, error: saveErr } = await supabase
    .from("talent_profiles")
    .upsert(
      { user_id: uid, handles, pasted_text: pastedText, extraction, suggested_tags: suggested, parser, parser_model: model, status: "parsed", parsed_at: now },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();
  if (saveErr) return NextResponse.json({ error: saveErr.message }, { status: 500 });

  const { data: docs } = await supabase.from("talent_documents").select("*").eq("user_id", uid).order("created_at");
  const profile: TalentProfile = {
    userId: uid,
    freelancerId: saved.freelancer_id ?? null,
    handles,
    pastedText,
    extraction,
    parser,
    parserModel: model,
    status: "parsed",
    parsedAt: now,
    confirmedAt: saved.confirmed_at ?? null,
    tags: suggested,
    documents: (docs ?? []).map(mapDoc),
  };
  return NextResponse.json({ profile, parser, notes } satisfies ParseResponse);
}

function mapDoc(d: Record<string, unknown>): TalentDocument {
  return {
    id: String(d.id),
    kind: d.kind as DocKind,
    fileName: String(d.file_name),
    mimeType: String(d.mime_type),
    sizeBytes: Number(d.size_bytes),
    storagePath: (d.storage_path as string) ?? null,
    createdAt: String(d.created_at),
  };
}
