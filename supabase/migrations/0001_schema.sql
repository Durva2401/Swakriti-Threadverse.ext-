-- Swakriti marketplace schema
-- Postgres / Supabase. Run in order: 0001_schema.sql, 0002_security.sql, then seed.sql.
-- Money is stored as whole rupees (integer INR) for the prototype.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('customer', 'maker', 'freelancer', 'admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.verification_status as enum ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'resubmission_required');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.product_status as enum ('draft', 'pending_review', 'published', 'out_of_stock', 'rejected');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.order_status as enum ('placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.payment_method as enum ('cod', 'demo_online', 'razorpay');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.payment_status as enum ('pending', 'authorized', 'paid', 'failed', 'refunded');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.payout_status as enum ('pending', 'processing', 'paid', 'failed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.freelancer_role as enum ('store_ops', 'content_reach', 'finance_pricing');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.task_status as enum ('todo', 'in_progress', 'in_review', 'completed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.task_priority as enum ('low', 'medium', 'high');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Shared updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Users (profiles extend auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  avatar_url text,
  role public.user_role not null default 'customer',
  default_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles (role);
create or replace trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

-- Business rules (revenue split, shipping, coupons). Read by place_order().
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique,
  name text not null,
  description text not null default '',
  art jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.maker_profiles (
  id text primary key default gen_random_uuid()::text,
  user_id uuid unique references public.profiles (id) on delete set null,
  slug text not null unique,
  full_name text not null,
  email text,
  phone text,
  craft text not null,
  category_id text references public.categories (id),
  city text not null,
  state text not null,
  years_experience int not null default 0,
  business_type text,
  short_story text not null default '',
  biography text not null default '',
  heritage text not null default '',
  process text[] not null default '{}',
  materials text[] not null default '{}',
  impact text not null default '',
  verification_status public.verification_status not null default 'draft',
  verified_at timestamptz,
  initials text not null default '',
  portrait_tone text not null default '#173D32',
  avatar_url text,
  art jsonb,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists maker_profiles_status_idx on public.maker_profiles (verification_status);
create index if not exists maker_profiles_category_idx on public.maker_profiles (category_id);
create or replace trigger maker_profiles_updated_at before update on public.maker_profiles for each row execute function public.set_updated_at();

-- Private verification documents. Files live in the private "maker-documents" bucket.
create table if not exists public.maker_verification (
  id text primary key default gen_random_uuid()::text,
  maker_id text not null references public.maker_profiles (id) on delete cascade,
  document_type text not null check (document_type in ('identity', 'business', 'craft_evidence', 'other')),
  storage_path text,
  status public.verification_status not null default 'submitted',
  reviewer_id uuid references public.profiles (id),
  reviewer_notes text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists maker_verification_maker_idx on public.maker_verification (maker_id);
create index if not exists maker_verification_status_idx on public.maker_verification (status);

create table if not exists public.shops (
  id text primary key default gen_random_uuid()::text,
  maker_id text not null unique references public.maker_profiles (id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text not null default '',
  banner_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create or replace trigger shops_updated_at before update on public.shops for each row execute function public.set_updated_at();

create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  shop_id text references public.shops (id) on delete cascade,
  maker_id text not null references public.maker_profiles (id) on delete cascade,
  category_id text references public.categories (id),
  slug text not null unique,
  name text not null,
  short_description text not null default '',
  description text not null default '',
  price int not null check (price >= 0),
  compare_at_price int check (compare_at_price is null or compare_at_price >= 0),
  stock int not null default 0 check (stock >= 0),
  technique text not null default '',
  materials text[] not null default '{}',
  dimensions text not null default '',
  weight text not null default '',
  care text not null default '',
  ships_in text not null default 'Ships in 3 to 5 days',
  status public.product_status not null default 'draft',
  featured boolean not null default false,
  art jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_maker_idx on public.products (maker_id);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_status_idx on public.products (status);
create index if not exists products_created_idx on public.products (created_at desc);
create index if not exists products_search_idx on public.products using gin (to_tsvector('english', name || ' ' || short_description || ' ' || technique));
create or replace trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();

create table if not exists public.product_images (
  id text primary key default gen_random_uuid()::text,
  product_id text not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images (product_id, sort_order);

-- ---------------------------------------------------------------------------
-- Freelance pods
-- ---------------------------------------------------------------------------
create table if not exists public.freelancer_profiles (
  id text primary key default gen_random_uuid()::text,
  user_id uuid unique references public.profiles (id) on delete set null,
  full_name text not null,
  initials text not null default '',
  college text not null default '',
  city text not null default '',
  role public.freelancer_role not null,
  skills text[] not null default '{}',
  availability text not null default 'available' check (availability in ('available', 'limited', 'full')),
  rating numeric(2, 1) not null default 0,
  completed_tasks int not null default 0,
  status text not null default 'applied' check (status in ('applied', 'onboarding', 'active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists freelancer_profiles_role_idx on public.freelancer_profiles (role, status);
create or replace trigger freelancer_profiles_updated_at before update on public.freelancer_profiles for each row execute function public.set_updated_at();

create table if not exists public.pods (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  completion int not null default 0 check (completion between 0 and 100),
  performance int not null default 0 check (performance between 0 and 100),
  status text not null default 'active' check (status in ('forming', 'active', 'paused')),
  created_at timestamptz not null default now()
);

-- One member per role per pod. A freelancer may serve on more than one pod.
create table if not exists public.pod_members (
  pod_id text not null references public.pods (id) on delete cascade,
  freelancer_id text not null references public.freelancer_profiles (id) on delete cascade,
  role public.freelancer_role not null,
  joined_at timestamptz not null default now(),
  primary key (pod_id, role)
);
create index if not exists pod_members_freelancer_idx on public.pod_members (freelancer_id);

-- Pod ↔ maker assignment history. Only one active assignment per maker.
create table if not exists public.pod_assignments (
  id text primary key default gen_random_uuid()::text,
  pod_id text not null references public.pods (id) on delete cascade,
  maker_id text not null references public.maker_profiles (id) on delete cascade,
  assigned_by uuid references public.profiles (id),
  active boolean not null default true,
  assigned_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index if not exists pod_assignments_one_active_per_maker on public.pod_assignments (maker_id) where active;
create index if not exists pod_assignments_pod_idx on public.pod_assignments (pod_id);

create table if not exists public.tasks (
  id text primary key default gen_random_uuid()::text,
  pod_id text not null references public.pods (id) on delete cascade,
  maker_id text not null references public.maker_profiles (id) on delete cascade,
  assignee_id text references public.freelancer_profiles (id) on delete set null,
  created_by uuid references public.profiles (id),
  title text not null,
  description text not null default '',
  priority public.task_priority not null default 'medium',
  status public.task_status not null default 'todo',
  due_date date,
  deliverables jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_pod_idx on public.tasks (pod_id, status);
create index if not exists tasks_assignee_idx on public.tasks (assignee_id);
create or replace trigger tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();

create table if not exists public.task_comments (
  id text primary key default gen_random_uuid()::text,
  task_id text not null references public.tasks (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text not null default '',
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists task_comments_task_idx on public.task_comments (task_id);

-- ---------------------------------------------------------------------------
-- Starter kits
-- ---------------------------------------------------------------------------
create table if not exists public.starter_kits (
  id text primary key default gen_random_uuid()::text,
  maker_id text not null unique references public.maker_profiles (id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.starter_kit_items (
  id text primary key default gen_random_uuid()::text,
  kit_id text not null references public.starter_kits (id) on delete cascade,
  step int not null,
  label text not null,
  completed boolean not null default false,
  completed_by uuid references public.profiles (id),
  completed_at timestamptz,
  unique (kit_id, step)
);

-- ---------------------------------------------------------------------------
-- Cart, wishlist, reviews
-- ---------------------------------------------------------------------------
create table if not exists public.carts (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  coupon_code text,
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  cart_id text not null references public.carts (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  quantity int not null check (quantity > 0),
  added_at timestamptz not null default now(),
  primary key (cart_id, product_id)
);

create table if not exists public.wishlists (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.reviews (
  id text primary key default gen_random_uuid()::text,
  product_id text not null references public.products (id) on delete cascade,
  maker_id text not null references public.maker_profiles (id) on delete cascade,
  customer_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  rating int not null check (rating between 1 and 5),
  title text not null default '',
  body text not null default '',
  created_at timestamptz not null default now()
);
create unique index if not exists reviews_one_per_customer_product on public.reviews (product_id, customer_id) where customer_id is not null;
create index if not exists reviews_product_idx on public.reviews (product_id);
create index if not exists reviews_maker_idx on public.reviews (maker_id);

-- ---------------------------------------------------------------------------
-- Orders, payments, revenue split ledger
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id text primary key default gen_random_uuid()::text,
  order_number text not null unique,
  customer_id uuid references public.profiles (id) on delete set null,
  customer_email text not null,
  shipping_address jsonb not null,
  subtotal int not null,
  discount int not null default 0,
  coupon_code text,
  shipping_fee int not null default 0,
  total int not null,
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pending',
  status public.order_status not null default 'placed',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_customer_idx on public.orders (customer_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create or replace trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id text primary key default gen_random_uuid()::text,
  order_id text not null references public.orders (id) on delete cascade,
  product_id text references public.products (id) on delete set null,
  maker_id text not null references public.maker_profiles (id),
  product_name text not null,
  product_slug text not null,
  unit_price int not null,
  quantity int not null check (quantity > 0),
  line_total int not null,
  art jsonb
);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_maker_idx on public.order_items (maker_id);

create table if not exists public.order_status_history (
  id bigserial primary key,
  order_id text not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text,
  changed_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);
create index if not exists order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table if not exists public.payments (
  id text primary key default gen_random_uuid()::text,
  order_id text not null references public.orders (id) on delete cascade,
  provider public.payment_method not null,
  amount int not null,
  status public.payment_status not null default 'pending',
  reference text,
  is_simulated boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists payments_order_idx on public.payments (order_id);

-- The transaction ledger: one row per maker per order.
create table if not exists public.revenue_splits (
  id text primary key default gen_random_uuid()::text,
  order_id text not null references public.orders (id) on delete cascade,
  maker_id text not null references public.maker_profiles (id),
  pod_id text references public.pods (id),
  gross_amount int not null,
  maker_share int not null,
  pod_share int not null,
  platform_share int not null,
  maker_pct numeric(5, 2) not null,
  pod_pct numeric(5, 2) not null,
  platform_pct numeric(5, 2) not null,
  payout_status public.payout_status not null default 'pending',
  created_at timestamptz not null default now(),
  check (maker_share + pod_share + platform_share = gross_amount)
);
create index if not exists revenue_splits_order_idx on public.revenue_splits (order_id);
create index if not exists revenue_splits_maker_idx on public.revenue_splits (maker_id, payout_status);

-- Simulated payouts (no real money moves in the prototype).
create table if not exists public.payout_transactions (
  id text primary key default gen_random_uuid()::text,
  revenue_split_id text not null references public.revenue_splits (id) on delete cascade,
  recipient_type text not null check (recipient_type in ('maker', 'pod')),
  recipient_id text not null,
  amount int not null,
  status public.payout_status not null default 'pending',
  reference text,
  is_simulated boolean not null default true,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists payout_transactions_split_idx on public.payout_transactions (revenue_split_id);

-- ---------------------------------------------------------------------------
-- Notifications and public sign-ups
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('order', 'task', 'verification', 'deadline', 'product', 'system')),
  title text not null,
  body text not null default '',
  href text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, read, created_at desc);

create table if not exists public.newsletter_subscribers (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('maker', 'freelancer', 'contact')),
  full_name text not null,
  email text not null,
  phone text,
  city text,
  detail text,
  message text,
  created_at timestamptz not null default now()
);
