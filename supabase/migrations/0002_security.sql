-- Swakriti: auth trigger, role helpers, server-side order placement, RLS, storage.

-- ---------------------------------------------------------------------------
-- Role helpers (security definer so policies can call them without recursion)
-- ---------------------------------------------------------------------------
create or replace function public.current_role_name() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.my_maker_id() returns text
language sql stable security definer set search_path = public as $$
  select id from public.maker_profiles where user_id = auth.uid()
$$;

create or replace function public.my_freelancer_id() returns text
language sql stable security definer set search_path = public as $$
  select id from public.freelancer_profiles where user_id = auth.uid()
$$;

create or replace function public.my_pod_ids() returns setof text
language sql stable security definer set search_path = public as $$
  select pm.pod_id from public.pod_members pm
  join public.freelancer_profiles f on f.id = pm.freelancer_id
  where f.user_id = auth.uid()
  union
  select pa.pod_id from public.pod_assignments pa
  join public.maker_profiles m on m.id = pa.maker_id
  where pa.active and m.user_id = auth.uid()
$$;

-- Order access helpers (definer rights avoid recursive policies between orders and order_items)
create or replace function public.is_my_order(p_order_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.orders where id = p_order_id and customer_id = auth.uid())
$$;

create or replace function public.order_has_my_items(p_order_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.order_items oi
                 join public.maker_profiles m on m.id = oi.maker_id
                 where oi.order_id = p_order_id and m.user_id = auth.uid())
$$;

-- ---------------------------------------------------------------------------
-- New auth user -> profile. Role can be chosen at sign-up, but never 'admin'.
-- Google sign-ups arrive with full_name / avatar_url in raw_user_meta_data.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  requested text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case when requested in ('customer', 'maker', 'freelancer') then requested::public.user_role else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users cannot change their own role. Only admins (or SQL editor / service role) can.
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can change roles';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------------
-- place_order: the only way to create an order. Runs with definer rights so
-- prices, stock and the revenue split are computed on the server, never trusted
-- from the browser.
--   p_items: [{"product_id": "...", "quantity": 1}, ...]
-- ---------------------------------------------------------------------------
create or replace function public.place_order(
  p_items jsonb,
  p_address jsonb,
  p_coupon text default null,
  p_payment_method public.payment_method default 'cod'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_split jsonb := (select value from platform_settings where key = 'revenue_split');
  v_ship jsonb := (select value from platform_settings where key = 'shipping');
  v_coupons jsonb := coalesce((select value from platform_settings where key = 'coupons'), '[]'::jsonb);
  v_coupon jsonb;
  v_order_id text := 'ord_' || replace(gen_random_uuid()::text, '-', '');
  v_number text := 'SWK-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(random()::text), 1, 5));
  v_subtotal int := 0;
  v_discount int := 0;
  v_shipping int := 0;
  v_item jsonb;
  v_product record;
  v_qty int;
  v_maker record;
  v_alloc int := 0;
  v_maker_count int;
  v_idx int := 0;
  v_mdisc int;
  v_gross int;
  v_mshare int;
  v_pshare int;
  v_payment_status public.payment_status := 'pending';
begin
  if v_uid is null then
    raise exception 'Please sign in to place an order';
  end if;
  -- 'razorpay' orders start with payment pending; the server marks them paid only
  -- after verifying Razorpay's signature (see confirm_razorpay_payment).
  if p_payment_method = 'demo_online' then
    raise exception 'Simulated payments are only available in demo mode';
  end if;
  if jsonb_array_length(coalesce(p_items, '[]'::jsonb)) = 0 then
    raise exception 'Your cart is empty';
  end if;
  select email into v_email from profiles where id = v_uid;

  drop table if exists _lines;
  create temp table _lines (product_id text, maker_id text, name text, slug text, price int, qty int, art jsonb) on commit drop;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, (v_item ->> 'quantity')::int);
    select * into v_product from products where id = v_item ->> 'product_id' for update;
    if not found or v_product.status <> 'published' then
      raise exception 'A product in your cart is no longer available';
    end if;
    if v_product.stock < v_qty then
      raise exception 'Only % left of %', v_product.stock, v_product.name;
    end if;
    insert into _lines values (v_product.id, v_product.maker_id, v_product.name, v_product.slug, v_product.price, v_qty, v_product.art -> 0);
    v_subtotal := v_subtotal + v_product.price * v_qty;
  end loop;

  -- Coupon
  if p_coupon is not null and length(trim(p_coupon)) > 0 then
    select c.value into v_coupon from jsonb_array_elements(v_coupons) as c(value)
    where upper(c.value ->> 'code') = upper(trim(p_coupon));
    if v_coupon is not null and v_subtotal >= (v_coupon ->> 'minSubtotal')::int then
      if v_coupon ->> 'kind' = 'percent' then
        v_discount := round(v_subtotal * (v_coupon ->> 'value')::numeric / 100);
      else
        v_discount := (v_coupon ->> 'value')::int;
      end if;
      v_discount := least(v_discount, v_subtotal);
    end if;
  end if;

  if v_subtotal - v_discount < (v_ship ->> 'freeAbove')::int then
    v_shipping := (v_ship ->> 'flatFee')::int;
  end if;


  insert into orders (id, order_number, customer_id, customer_email, shipping_address, subtotal, discount, coupon_code,
                      shipping_fee, total, payment_method, payment_status, status)
  values (v_order_id, v_number, v_uid, coalesce(p_address ->> 'email', v_email), p_address, v_subtotal, v_discount,
          case when v_discount > 0 then upper(trim(p_coupon)) end, v_shipping, v_subtotal - v_discount + v_shipping,
          p_payment_method, v_payment_status, 'placed');

  insert into order_items (order_id, product_id, maker_id, product_name, product_slug, unit_price, quantity, line_total, art)
  select v_order_id, product_id, maker_id, name, slug, price, qty, price * qty, art from _lines;

  update products p set stock = p.stock - l.qty,
    status = case when p.stock - l.qty = 0 then 'out_of_stock'::product_status else p.status end
  from _lines l where p.id = l.product_id;

  insert into order_status_history (order_id, status, changed_by) values (v_order_id, 'placed', v_uid);

  insert into payments (order_id, provider, amount, status, reference, is_simulated)
  values (v_order_id, p_payment_method, v_subtotal - v_discount + v_shipping, v_payment_status,
          case when p_payment_method = 'demo_online' then 'DEMO-PAY-' || upper(substr(md5(random()::text), 1, 8)) end,
          p_payment_method = 'demo_online');

  -- Revenue split per maker. Discount allocated pro rata; last maker absorbs rounding.
  select count(distinct maker_id) into v_maker_count from _lines;
  for v_maker in select maker_id, sum(price * qty)::int as gross from _lines group by maker_id order by maker_id loop
    v_idx := v_idx + 1;
    if v_idx = v_maker_count then
      v_mdisc := v_discount - v_alloc;
    else
      v_mdisc := case when v_subtotal > 0 then round(v_maker.gross::numeric / v_subtotal * v_discount) else 0 end;
    end if;
    v_alloc := v_alloc + v_mdisc;
    v_gross := v_maker.gross - v_mdisc;
    v_mshare := round(v_gross * (v_split ->> 'makerPct')::numeric / 100);
    v_pshare := round(v_gross * (v_split ->> 'podPct')::numeric / 100);
    insert into revenue_splits (order_id, maker_id, pod_id, gross_amount, maker_share, pod_share, platform_share,
                                maker_pct, pod_pct, platform_pct)
    values (v_order_id, v_maker.maker_id,
            (select pod_id from pod_assignments where maker_id = v_maker.maker_id and active limit 1),
            v_gross, v_mshare, v_pshare, v_gross - v_mshare - v_pshare,
            (v_split ->> 'makerPct')::numeric, (v_split ->> 'podPct')::numeric, (v_split ->> 'platformPct')::numeric);

    -- Notify the maker (if they have an account)
    insert into notifications (user_id, type, title, body, href)
    select m.user_id, 'order', 'New order ' || v_number, 'You have a new order to fulfil.', '/maker/orders'
    from maker_profiles m where m.id = v_maker.maker_id and m.user_id is not null;
  end loop;

  if p_payment_method <> 'razorpay' then
    insert into notifications (user_id, type, title, body, href)
    values (v_uid, 'order', 'Order placed: ' || v_number, 'Thank you for supporting independent makers.', '/orders/' || v_order_id);
  end if;

  -- Clear the server-side cart if there is one
  delete from cart_items where cart_id in (select id from carts where user_id = v_uid);

  return jsonb_build_object('order_id', v_order_id, 'order_number', v_number);
end $$;

revoke all on function public.place_order(jsonb, jsonb, text, public.payment_method) from public, anon;
grant execute on function public.place_order(jsonb, jsonb, text, public.payment_method) to authenticated;

-- Customers can cancel before dispatch. Restores stock and voids the split.
create or replace function public.cancel_order(p_order_id text) returns void
language plpgsql security definer set search_path = public as $$
declare v_order orders%rowtype;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found or (v_order.customer_id <> auth.uid() and not is_admin()) then
    raise exception 'Order not found';
  end if;
  if v_order.status not in ('placed', 'confirmed') then
    raise exception 'This order can no longer be cancelled';
  end if;
  update orders set status = 'cancelled',
    payment_status = case when payment_status = 'paid' then 'refunded'::payment_status else 'failed'::payment_status end
  where id = p_order_id;
  update products p set stock = p.stock + oi.quantity,
    status = case when p.status = 'out_of_stock' then 'published'::product_status else p.status end
  from order_items oi where oi.order_id = p_order_id and oi.product_id = p.id;
  update revenue_splits set payout_status = 'failed' where order_id = p_order_id;
  insert into order_status_history (order_id, status, note, changed_by)
  values (p_order_id, 'cancelled', 'Cancelled by customer', auth.uid());
end $$;
grant execute on function public.cancel_order(text) to authenticated;

-- Admin / maker: advance order status.
create or replace function public.update_order_status(p_order_id text, p_status public.order_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (is_admin() or exists (select 1 from order_items where order_id = p_order_id and maker_id = my_maker_id())) then
    raise exception 'Not allowed';
  end if;
  update orders set status = p_status,
    payment_status = case when p_status = 'delivered' and payment_method = 'cod' then 'paid'::payment_status else payment_status end
  where id = p_order_id;
  insert into order_status_history (order_id, status, note, changed_by) values (p_order_id, p_status, p_note, auth.uid());
  insert into notifications (user_id, type, title, body, href)
  select customer_id, 'order', 'Order ' || order_number || ' is ' || replace(p_status::text, '_', ' '), coalesce(p_note, ''), '/orders/' || id
  from orders where id = p_order_id and customer_id is not null;
end $$;
grant execute on function public.update_order_status(text, public.order_status, text) to authenticated;

-- Admin: simulate payout completion (no real transfer).
create or replace function public.simulate_payout(p_split_id text, p_status public.payout_status default 'paid')
returns void language plpgsql security definer set search_path = public as $$
declare s revenue_splits%rowtype;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update revenue_splits set payout_status = p_status where id = p_split_id returning * into s;
  insert into payout_transactions (revenue_split_id, recipient_type, recipient_id, amount, status, reference, paid_at)
  values (s.id, 'maker', s.maker_id, s.maker_share, p_status, 'SIM-' || upper(substr(md5(random()::text), 1, 8)),
          case when p_status = 'paid' then now() end);
  if s.pod_id is not null then
    insert into payout_transactions (revenue_split_id, recipient_type, recipient_id, amount, status, reference, paid_at)
    values (s.id, 'pod', s.pod_id, s.pod_share, p_status, 'SIM-' || upper(substr(md5(random()::text), 1, 8)),
            case when p_status = 'paid' then now() end);
  end if;
end $$;
grant execute on function public.simulate_payout(text, public.payout_status) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.categories enable row level security;
alter table public.maker_profiles enable row level security;
alter table public.maker_verification enable row level security;
alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.freelancer_profiles enable row level security;
alter table public.pods enable row level security;
alter table public.pod_members enable row level security;
alter table public.pod_assignments enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.starter_kits enable row level security;
alter table public.starter_kit_items enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.reviews enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.revenue_splits enable row level security;
alter table public.payout_transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.leads enable row level security;

-- Profiles
create policy "profiles: read own or admin" on public.profiles for select using (id = auth.uid() or is_admin());
create policy "profiles: update own or admin" on public.profiles for update using (id = auth.uid() or is_admin());

-- Settings: public read, admin write
create policy "settings: public read" on public.platform_settings for select using (true);
create policy "settings: admin write" on public.platform_settings for all using (is_admin()) with check (is_admin());

-- Public catalogue
create policy "categories: public read" on public.categories for select using (true);
create policy "categories: admin write" on public.categories for all using (is_admin()) with check (is_admin());

create policy "makers: public read approved" on public.maker_profiles for select
  using (verification_status = 'approved' or user_id = auth.uid() or is_admin());
create policy "makers: create own" on public.maker_profiles for insert
  with check (user_id = auth.uid() and verification_status in ('draft', 'submitted'));
create policy "makers: update own or admin" on public.maker_profiles for update
  using (user_id = auth.uid() or is_admin());

-- Verification documents are NEVER public
create policy "verification: owner or admin" on public.maker_verification for select
  using (maker_id = my_maker_id() or is_admin());
create policy "verification: owner submits" on public.maker_verification for insert
  with check (maker_id = my_maker_id());
create policy "verification: admin reviews" on public.maker_verification for update using (is_admin());

create policy "shops: public read" on public.shops for select
  using (is_published or maker_id = my_maker_id() or is_admin());
create policy "shops: owner or admin write" on public.shops for all
  using (maker_id = my_maker_id() or is_admin()) with check (maker_id = my_maker_id() or is_admin());

create policy "products: public read live" on public.products for select
  using (status in ('published', 'out_of_stock') or maker_id = my_maker_id() or is_admin());
-- Makers can only create products once verified, and cannot self-publish.
create policy "products: verified maker creates" on public.products for insert
  with check (
    maker_id = my_maker_id()
    and status in ('draft', 'pending_review')
    and exists (select 1 from maker_profiles where id = maker_id and verification_status = 'approved')
  );
create policy "products: owner or admin updates" on public.products for update
  using (maker_id = my_maker_id() or is_admin());
create policy "products: owner or admin deletes" on public.products for delete
  using (maker_id = my_maker_id() or is_admin());

create policy "product_images: public read" on public.product_images for select using (true);
create policy "product_images: owner write" on public.product_images for all
  using (exists (select 1 from products p where p.id = product_id and (p.maker_id = my_maker_id() or is_admin())))
  with check (exists (select 1 from products p where p.id = product_id and (p.maker_id = my_maker_id() or is_admin())));

-- Freelancers and pods: visible to admins, pod members and the pod's maker
create policy "freelancers: self, podmates, admin" on public.freelancer_profiles for select
  using (user_id = auth.uid() or is_admin()
         or id in (select freelancer_id from pod_members where pod_id in (select my_pod_ids())));
create policy "freelancers: apply" on public.freelancer_profiles for insert
  with check (user_id = auth.uid() and status = 'applied');
create policy "freelancers: update self or admin" on public.freelancer_profiles for update
  using (user_id = auth.uid() or is_admin());

create policy "pods: members, maker, admin" on public.pods for select using (is_admin() or id in (select my_pod_ids()));
create policy "pods: admin write" on public.pods for all using (is_admin()) with check (is_admin());
create policy "pod_members: members, maker, admin" on public.pod_members for select using (is_admin() or pod_id in (select my_pod_ids()));
create policy "pod_members: admin write" on public.pod_members for all using (is_admin()) with check (is_admin());
create policy "pod_assignments: members, maker, admin" on public.pod_assignments for select using (is_admin() or pod_id in (select my_pod_ids()));
create policy "pod_assignments: admin write" on public.pod_assignments for all using (is_admin()) with check (is_admin());

create policy "tasks: pod read" on public.tasks for select using (is_admin() or pod_id in (select my_pod_ids()));
create policy "tasks: pod write" on public.tasks for all
  using (is_admin() or pod_id in (select my_pod_ids())) with check (is_admin() or pod_id in (select my_pod_ids()));
create policy "task_comments: pod read" on public.task_comments for select
  using (is_admin() or task_id in (select id from tasks where pod_id in (select my_pod_ids())));
create policy "task_comments: pod write" on public.task_comments for insert
  with check (author_id = auth.uid() and (is_admin() or task_id in (select id from tasks where pod_id in (select my_pod_ids()))));

create policy "starter_kits: maker, pod, admin" on public.starter_kits for select
  using (is_admin() or maker_id = my_maker_id()
         or maker_id in (select maker_id from pod_assignments where active and pod_id in (select my_pod_ids())));
create policy "starter_kits: admin write" on public.starter_kits for all using (is_admin()) with check (is_admin());
create policy "starter_kit_items: read" on public.starter_kit_items for select
  using (kit_id in (select id from starter_kits));
create policy "starter_kit_items: pod or admin updates" on public.starter_kit_items for update
  using (is_admin() or kit_id in (select k.id from starter_kits k join pod_assignments pa on pa.maker_id = k.maker_id
                                   where pa.active and pa.pod_id in (select my_pod_ids())));

-- Customer-owned data
create policy "carts: own" on public.carts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "cart_items: own" on public.cart_items for all
  using (cart_id in (select id from carts where user_id = auth.uid()))
  with check (cart_id in (select id from carts where user_id = auth.uid()));
create policy "wishlists: own" on public.wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "reviews: public read" on public.reviews for select using (true);
-- Only after a delivered order containing the product
create policy "reviews: verified buyers" on public.reviews for insert
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from orders o join order_items oi on oi.order_id = o.id
      where o.customer_id = auth.uid() and o.status = 'delivered' and oi.product_id = reviews.product_id
    )
  );
create policy "reviews: delete own or admin" on public.reviews for delete using (customer_id = auth.uid() or is_admin());

-- Orders: inserts only via place_order(); customers, the makers involved and admins can read
create policy "orders: read" on public.orders for select
  using (customer_id = auth.uid() or is_admin() or order_has_my_items(id));
create policy "order_items: read" on public.order_items for select
  using (is_admin() or is_my_order(order_id) or maker_id = my_maker_id());
create policy "order_status_history: read" on public.order_status_history for select
  using (is_admin() or is_my_order(order_id) or order_has_my_items(order_id));
create policy "payments: read" on public.payments for select
  using (is_admin() or is_my_order(order_id));
create policy "revenue_splits: read" on public.revenue_splits for select
  using (is_admin() or maker_id = my_maker_id() or is_my_order(order_id));
create policy "payout_transactions: read" on public.payout_transactions for select
  using (is_admin() or (recipient_type = 'maker' and recipient_id = my_maker_id()));

create policy "notifications: own" on public.notifications for select using (user_id = auth.uid());
create policy "notifications: mark read" on public.notifications for update using (user_id = auth.uid());

create policy "newsletter: anyone subscribes" on public.newsletter_subscribers for insert with check (true);
create policy "newsletter: admin reads" on public.newsletter_subscribers for select using (is_admin());
create policy "leads: anyone submits" on public.leads for insert with check (true);
create policy "leads: admin reads" on public.leads for select using (is_admin());

-- ---------------------------------------------------------------------------
-- Storage buckets
--   product-images: public read, makers write into their own folder
--   maker-documents: PRIVATE, owner + admin only
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('maker-documents', 'maker-documents', false) on conflict (id) do nothing;

create policy "product images: public read" on storage.objects for select using (bucket_id = 'product-images');
create policy "product images: makers upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "product images: makers manage own" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "maker docs: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'maker-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "maker docs: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'maker-documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- API grants. Row Level Security above still decides which rows each user sees;
-- these only expose the tables to the Data API (some newer projects don't by default).
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant insert on public.newsletter_subscribers, public.leads to anon;
grant usage, select on all sequences in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- Make yourself an admin (run separately, after signing up once):
--   update public.profiles set role = 'admin' where email = 'you@example.com';
-- ---------------------------------------------------------------------------
