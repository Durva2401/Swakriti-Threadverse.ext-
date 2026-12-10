-- Swakriti: talent parser (resumes, DigiLocker results, certificates, handles -> tags).
-- Safe to run more than once. Run after 0001-0004.
--
-- Uploaded documents are private personal data:
--   * files live in the private "talent-documents" bucket under <user id>/...
--   * only the owner and admins can read the rows or the files
--   * only admins can mark a tag as verified

create table if not exists public.talent_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  freelancer_id text references public.freelancer_profiles (id) on delete set null,
  handles jsonb not null default '{}'::jsonb,
  pasted_text text not null default '',
  extraction jsonb,
  suggested_tags jsonb not null default '[]'::jsonb,
  parser text,
  parser_model text,
  status text not null default 'draft' check (status in ('draft', 'parsed', 'confirmed')),
  parsed_at timestamptz,
  confirmed_at timestamptz,
  parse_day date,
  parse_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create or replace trigger talent_profiles_updated_at before update on public.talent_profiles for each row execute function public.set_updated_at();

create table if not exists public.talent_documents (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('resume', 'marksheet', 'certificate', 'achievement', 'other')),
  file_name text not null,
  mime_type text not null,
  size_bytes int not null default 0,
  storage_path text,
  created_at timestamptz not null default now()
);
create index if not exists talent_documents_user_idx on public.talent_documents (user_id);

create table if not exists public.talent_tags (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('skill', 'domain', 'language', 'education', 'achievement', 'experience')),
  tag text not null,
  label text not null,
  confidence numeric(3, 2) not null default 0.5 check (confidence between 0 and 1),
  source text not null default 'ai' check (source in ('ai', 'rules', 'self', 'admin')),
  evidence text not null default '',
  admin_verified boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, category, tag)
);
create index if not exists talent_tags_lookup_idx on public.talent_tags (category, tag);

-- ---------------------------------------------------------------------------
-- Guards: users can't verify their own tags or reset their parse counter.
-- ---------------------------------------------------------------------------
create or replace function public.guard_talent_tag() returns trigger
language plpgsql as $$
begin
  if public.is_end_user_call() then
    if tg_op = 'INSERT' then new.admin_verified := false;
    else new.admin_verified := old.admin_verified; end if;
  end if;
  return new;
end $$;
drop trigger if exists talent_tags_guard on public.talent_tags;
create trigger talent_tags_guard before insert or update on public.talent_tags
  for each row execute function public.guard_talent_tag();

create or replace function public.guard_talent_profile() returns trigger
language plpgsql as $$
begin
  if public.is_end_user_call() then
    if tg_op = 'INSERT' then
      new.parse_day := null; new.parse_count := 0; new.confirmed_at := null;
      if new.status = 'confirmed' then new.status := 'parsed'; end if;
    else
      new.parse_day := old.parse_day; new.parse_count := old.parse_count;
      new.user_id := old.user_id;
      new.confirmed_at := old.confirmed_at;
      if new.status = 'confirmed' and old.status <> 'confirmed' then new.status := old.status; end if;
    end if;
    new.freelancer_id := (select id from public.freelancer_profiles where user_id = new.user_id);
  end if;
  return new;
end $$;
drop trigger if exists talent_profiles_guard on public.talent_profiles;
create trigger talent_profiles_guard before insert or update on public.talent_profiles
  for each row execute function public.guard_talent_profile();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.talent_profiles enable row level security;
alter table public.talent_documents enable row level security;
alter table public.talent_tags enable row level security;

drop policy if exists "talent profiles: owner or admin" on public.talent_profiles;
create policy "talent profiles: owner or admin" on public.talent_profiles for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "talent documents: owner or admin" on public.talent_documents;
create policy "talent documents: owner or admin" on public.talent_documents for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "talent tags: owner or admin" on public.talent_tags;
create policy "talent tags: owner or admin" on public.talent_tags for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Rate limit for the AI parser: 10 parses per person per day.
-- ---------------------------------------------------------------------------
create or replace function public.begin_talent_parse() returns void
language plpgsql security definer set search_path = public as $$
declare p talent_profiles%rowtype;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  insert into talent_profiles (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select * into p from talent_profiles where user_id = auth.uid() for update;
  if p.parse_day = current_date and p.parse_count >= 10 and not public.is_admin() then
    raise exception 'Daily limit reached: you can run the parser 10 times a day. Edit your tags by hand or try again tomorrow.';
  end if;
  update talent_profiles
    set parse_count = case when parse_day = current_date then parse_count + 1 else 1 end,
        parse_day = current_date
    where user_id = auth.uid();
end $$;
revoke all on function public.begin_talent_parse() from public, anon;
grant execute on function public.begin_talent_parse() to authenticated;

-- ---------------------------------------------------------------------------
-- Confirm: the person reviews the tags, then this replaces their tag set,
-- marks the profile confirmed and copies skill labels onto their freelancer
-- profile so pods and the existing admin pages see them.
-- p_tags: [{category, tag, label, confidence, source, evidence}]
-- ---------------------------------------------------------------------------
create or replace function public.confirm_talent_profile(p_tags jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_skills text[]; v_verified text[];
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  if jsonb_typeof(p_tags) <> 'array' or jsonb_array_length(p_tags) > 120 then raise exception 'Invalid tags'; end if;
  insert into talent_profiles (user_id) values (v_uid) on conflict (user_id) do nothing;

  -- Keep admin verification on tags that survive the edit.
  select coalesce(array_agg(category || ':' || tag), '{}') into v_verified
    from talent_tags where user_id = v_uid and admin_verified;
  delete from talent_tags where user_id = v_uid;
  insert into talent_tags (user_id, category, tag, label, confidence, source, evidence, admin_verified)
  select v_uid, t->>'category', left(t->>'tag', 60), left(t->>'label', 80),
         least(1, greatest(0, coalesce((t->>'confidence')::numeric, 0.5))),
         case when t->>'source' in ('ai', 'rules', 'self') then t->>'source' else 'self' end,
         left(coalesce(t->>'evidence', ''), 300),
         ((t->>'category') || ':' || (t->>'tag')) = any (v_verified)
  from jsonb_array_elements(p_tags) t
  where t->>'category' in ('skill', 'domain', 'language', 'education', 'achievement', 'experience')
    and coalesce(t->>'tag', '') <> ''
  on conflict (user_id, category, tag) do nothing;

  update talent_profiles
    set status = 'confirmed', confirmed_at = now(),
        freelancer_id = (select id from freelancer_profiles where user_id = v_uid)
    where user_id = v_uid;

  select array_agg(label order by confidence desc) into v_skills
    from (select label, confidence from talent_tags where user_id = v_uid and category = 'skill' order by confidence desc limit 12) s;
  update freelancer_profiles set skills = coalesce(v_skills, skills) where user_id = v_uid;
end $$;
revoke all on function public.confirm_talent_profile(jsonb) from public, anon;
grant execute on function public.confirm_talent_profile(jsonb) to authenticated;

-- Admin marks a tag as checked against the original document.
create or replace function public.verify_talent_tag(p_user_id uuid, p_category text, p_tag text, p_verified boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update talent_tags set admin_verified = p_verified where user_id = p_user_id and category = p_category and tag = p_tag;
end $$;
revoke all on function public.verify_talent_tag(uuid, text, text, boolean) from public, anon;
grant execute on function public.verify_talent_tag(uuid, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Private storage for the uploaded documents
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('talent-documents', 'talent-documents', false, 10485760)
on conflict (id) do update set public = false;

drop policy if exists "talent docs: owner or admin reads" on storage.objects;
create policy "talent docs: owner or admin reads" on storage.objects for select to authenticated
  using (bucket_id = 'talent-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "talent docs: owner uploads" on storage.objects;
create policy "talent docs: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'talent-documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "talent docs: owner or admin deletes" on storage.objects;
create policy "talent docs: owner or admin deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'talent-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- For databases that ran an earlier copy of this file
alter table public.talent_profiles add column if not exists suggested_tags jsonb not null default '[]'::jsonb;
alter table public.talent_profiles add column if not exists parser_model text;
-- Parser can be Groq, OpenRouter, Claude or keyword rules
alter table public.talent_profiles drop constraint if exists talent_profiles_parser_check;
alter table public.talent_profiles add constraint talent_profiles_parser_check check (parser is null or parser in ('groq', 'openrouter', 'claude', 'rules'));
