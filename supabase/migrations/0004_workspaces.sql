-- Swakriti phase 2: maker, freelancer and admin workspaces.
-- Safe to run more than once. Run after 0001, 0002 and 0003.
--
-- Adds: verification workflow, product moderation, pods with auto-assignment,
-- starter-kit automation, task notifications and deadline reminders, pod access
-- to the payout ledger, and guards so users can never approve or publish themselves.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
alter table public.products add column if not exists moderation_note text;
alter table public.freelancer_profiles add column if not exists bio text not null default '';
alter table public.notifications add column if not exists dedupe_key text;
create unique index if not exists notifications_dedupe_idx on public.notifications (user_id, dedupe_key) where dedupe_key is not null;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
-- True when the statement comes straight from a signed-in user through the API
-- (not from a security-definer function, the SQL editor or the service role).
create or replace function public.is_end_user_call() returns boolean
language sql stable as $$
  select current_user in ('authenticated', 'anon') and not public.is_admin()
$$;

create or replace function public.notify_admins(p_type text, p_title text, p_body text, p_href text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, title, body, href)
  select id, p_type, p_title, coalesce(p_body, ''), p_href from profiles where role = 'admin'
$$;
revoke all on function public.notify_admins(text, text, text, text) from public, anon, authenticated;

-- Orders that contain items from a maker whose pod I'm in (Store & Operations work on fulfilment).
create or replace function public.order_in_my_pods(p_order_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from order_items oi
    join pod_assignments pa on pa.maker_id = oi.maker_id and pa.active
    join pod_members pm on pm.pod_id = pa.pod_id
    join freelancer_profiles f on f.id = pm.freelancer_id
    where oi.order_id = p_order_id and f.user_id = auth.uid()
  )
$$;

-- ---------------------------------------------------------------------------
-- Guards: users can edit their own records, but never their own approval,
-- publication, ratings or payouts. (Invoker triggers: they see the real caller.)
-- ---------------------------------------------------------------------------
create or replace function public.guard_maker_profile() returns trigger
language plpgsql as $$
begin
  if not public.is_end_user_call() then return new; end if;
  if tg_op = 'INSERT' then
    new.verification_status := 'draft';
    new.verified_at := null;
    new.featured := false;
  else
    new.verification_status := old.verification_status;
    new.verified_at := old.verified_at;
    new.featured := old.featured;
    new.user_id := old.user_id;
    new.slug := old.slug;
  end if;
  return new;
end $$;
drop trigger if exists maker_profiles_guard on public.maker_profiles;
create trigger maker_profiles_guard before insert or update on public.maker_profiles
  for each row execute function public.guard_maker_profile();

create or replace function public.guard_shop() returns trigger
language plpgsql as $$
begin
  if not public.is_end_user_call() then return new; end if;
  if tg_op = 'INSERT' then
    new.is_published := false;
  else
    new.is_published := old.is_published;
    new.maker_id := old.maker_id;
  end if;
  return new;
end $$;
drop trigger if exists shops_guard on public.shops;
create trigger shops_guard before insert or update on public.shops
  for each row execute function public.guard_shop();

create or replace function public.guard_product() returns trigger
language plpgsql as $$
begin
  if not public.is_end_user_call() then return new; end if;
  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'pending_review') then
      raise exception 'New products go to review before they are published';
    end if;
    new.featured := false;
    new.moderation_note := null;
    return new;
  end if;
  new.featured := old.featured;
  new.maker_id := old.maker_id;
  new.moderation_note := old.moderation_note;
  if new.status is distinct from old.status then
    if new.status = 'draft'
       or (new.status = 'pending_review' and old.status in ('draft', 'rejected'))
       or (new.status in ('published', 'out_of_stock') and old.status in ('published', 'out_of_stock')) then
      null;
    else
      raise exception 'Only the Swakriti team can publish or reject products';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists products_guard on public.products;
create trigger products_guard before insert or update on public.products
  for each row execute function public.guard_product();

create or replace function public.guard_freelancer() returns trigger
language plpgsql as $$
begin
  if not public.is_end_user_call() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'applied';
    new.rating := 0;
    new.completed_tasks := 0;
  else
    new.status := old.status;
    new.rating := old.rating;
    new.completed_tasks := old.completed_tasks;
    new.user_id := old.user_id;
    if old.status <> 'applied' then new.role := old.role; end if;
  end if;
  return new;
end $$;
drop trigger if exists freelancer_profiles_guard on public.freelancer_profiles;
create trigger freelancer_profiles_guard before insert or update on public.freelancer_profiles
  for each row execute function public.guard_freelancer();

-- ---------------------------------------------------------------------------
-- Maker verification
-- ---------------------------------------------------------------------------
create or replace function public.submit_maker_application(p_maker_id text) returns void
language plpgsql security definer set search_path = public as $$
declare m maker_profiles%rowtype;
begin
  select * into m from maker_profiles where id = p_maker_id for update;
  if not found or m.user_id is distinct from auth.uid() then raise exception 'Application not found'; end if;
  if m.verification_status not in ('draft', 'resubmission_required', 'rejected') then
    raise exception 'This application is already with our team';
  end if;
  if not exists (select 1 from maker_verification where maker_id = p_maker_id and document_type = 'identity') then
    raise exception 'Please add an identity document before submitting.';
  end if;
  update maker_profiles set verification_status = 'submitted' where id = p_maker_id;
  update maker_verification set status = 'submitted', submitted_at = now() where maker_id = p_maker_id;
  perform notify_admins('verification', 'New maker application', m.full_name || ' (' || m.craft || ') submitted documents.', '/admin/makers/' || m.id);
end $$;
revoke all on function public.submit_maker_application(text) from public, anon;
grant execute on function public.submit_maker_application(text) to authenticated;

create or replace function public.review_maker_application(p_maker_id text, p_decision public.verification_status, p_notes text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  m maker_profiles%rowtype;
  v_kit text;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if p_decision not in ('under_review', 'approved', 'rejected', 'resubmission_required') then raise exception 'Invalid decision'; end if;
  select * into m from maker_profiles where id = p_maker_id for update;
  if not found then raise exception 'Application not found'; end if;

  update maker_profiles set verification_status = p_decision,
    verified_at = case when p_decision = 'approved' then now() else verified_at end
  where id = p_maker_id;
  update maker_verification set status = p_decision, reviewer_id = auth.uid(), reviewed_at = now(),
    reviewer_notes = coalesce(nullif(p_notes, ''), reviewer_notes)
  where maker_id = p_maker_id;

  if p_decision = 'approved' then
    insert into shops (maker_id, name, slug, description, is_published)
    values (p_maker_id, m.full_name, m.slug, m.short_story, false)
    on conflict (maker_id) do nothing;
    insert into starter_kits (maker_id) values (p_maker_id) on conflict (maker_id) do nothing;
    select id into v_kit from starter_kits where maker_id = p_maker_id;
    insert into starter_kit_items (kit_id, step, label)
    select v_kit, s.step, s.label from (values
      (1, 'Maker profile completed'), (2, 'Craft story written'), (3, 'Product photography completed'),
      (4, 'Product catalog created'), (5, 'Pricing reviewed'), (6, 'Store banner created'),
      (7, 'Social media content prepared'), (8, 'Store published')) as s(step, label)
    on conflict (kit_id, step) do nothing;
  end if;

  if m.user_id is not null then
    insert into notifications (user_id, type, title, body, href) values (
      m.user_id, 'verification',
      case p_decision
        when 'approved' then 'You''re a Verified Maker'
        when 'under_review' then 'Your application is under review'
        when 'rejected' then 'Your application wasn''t approved'
        else 'Please update your application' end,
      case when p_decision = 'approved' then 'Your starter kit is ready and you can add products.'
           else coalesce(nullif(p_notes, ''), 'See your verification page for details.') end,
      case when p_decision = 'approved' then '/maker' else '/maker/onboarding' end);
  end if;
end $$;
revoke all on function public.review_maker_application(text, public.verification_status, text) from public, anon;
grant execute on function public.review_maker_application(text, public.verification_status, text) to authenticated;

-- Owners may remove a document while their application is still a draft.
drop policy if exists "verification: owner deletes draft" on public.maker_verification;
create policy "verification: owner deletes draft" on public.maker_verification for delete
  using (maker_id = my_maker_id() and status in ('draft', 'resubmission_required', 'rejected'));

-- ---------------------------------------------------------------------------
-- Product moderation
-- ---------------------------------------------------------------------------
create or replace function public.moderate_product(p_product_id text, p_decision text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare p products%rowtype;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into p from products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;
  update products set
    status = case p_decision
      when 'approve' then (case when p.stock > 0 then 'published' else 'out_of_stock' end)::product_status
      when 'reject' then 'rejected'::product_status
      when 'remove' then 'draft'::product_status
      else status end,
    moderation_note = nullif(p_note, '')
  where id = p_product_id;
  insert into notifications (user_id, type, title, body, href)
  select m.user_id, 'product',
    case p_decision when 'approve' then p.name || ' is live' when 'reject' then p.name || ' needs changes' else p.name || ' was unpublished' end,
    coalesce(nullif(p_note, ''), case when p_decision = 'approve' then 'Customers can now find it in the shop.' else 'See the note on the product.' end),
    '/maker/products'
  from maker_profiles m where m.id = p.maker_id and m.user_id is not null;
end $$;
revoke all on function public.moderate_product(text, text, text) from public, anon;
grant execute on function public.moderate_product(text, text, text) to authenticated;

-- Tell admins when a product is waiting for review.
create or replace function public.on_product_review_requested() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending_review' and (tg_op = 'INSERT' or old.status is distinct from 'pending_review') then
    perform notify_admins('product', 'Product waiting for review', new.name, '/admin/products');
  end if;
  return new;
end $$;
drop trigger if exists products_review_requested on public.products;
create trigger products_review_requested after insert or update of status on public.products
  for each row execute function public.on_product_review_requested();

-- ---------------------------------------------------------------------------
-- Freelancers
-- ---------------------------------------------------------------------------
create or replace function public.on_freelancer_applied() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform notify_admins('system', 'New freelancer application', new.full_name, '/admin/freelancers');
  return new;
end $$;
drop trigger if exists freelancer_applied on public.freelancer_profiles;
create trigger freelancer_applied after insert on public.freelancer_profiles
  for each row when (new.status = 'applied') execute function public.on_freelancer_applied();

create or replace function public.review_freelancer(p_freelancer_id text, p_decision text)
returns void language plpgsql security definer set search_path = public as $$
declare f freelancer_profiles%rowtype;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into f from freelancer_profiles where id = p_freelancer_id for update;
  if not found then raise exception 'Freelancer not found'; end if;
  update freelancer_profiles set status = case
    when p_decision = 'approve' and f.status = 'applied' then 'onboarding'
    when p_decision = 'approve' then 'active'
    else 'inactive' end
  where id = p_freelancer_id;
  if f.user_id is not null then
    insert into notifications (user_id, type, title, body, href) values (f.user_id, 'system',
      case when p_decision = 'approve' then 'Welcome to the Swakriti talent network' else 'Update on your application' end,
      case when p_decision = 'approve' then 'Finish onboarding to join a pod.' else 'We can''t offer a place right now.' end,
      '/freelancer');
  end if;
end $$;
revoke all on function public.review_freelancer(text, text) from public, anon;
grant execute on function public.review_freelancer(text, text) to authenticated;

create or replace function public.complete_freelancer_onboarding() returns void
language plpgsql security definer set search_path = public as $$
begin
  update freelancer_profiles set status = 'active' where user_id = auth.uid() and status = 'onboarding';
  if not found then raise exception 'Onboarding opens once your application is approved.'; end if;
end $$;
revoke all on function public.complete_freelancer_onboarding() from public, anon;
grant execute on function public.complete_freelancer_onboarding() to authenticated;

-- ---------------------------------------------------------------------------
-- Pods
-- ---------------------------------------------------------------------------
create or replace function public.set_pod_member(p_pod_id text, p_role public.freelancer_role, p_freelancer_id text)
returns void language plpgsql security definer set search_path = public as $$
declare f freelancer_profiles%rowtype; v_pod pods%rowtype;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into v_pod from pods where id = p_pod_id;
  if not found then raise exception 'Pod not found'; end if;
  select * into f from freelancer_profiles where id = p_freelancer_id;
  if not found or f.role <> p_role then raise exception 'That freelancer doesn''t work in this role'; end if;
  insert into pod_members (pod_id, freelancer_id, role) values (p_pod_id, p_freelancer_id, p_role)
  on conflict (pod_id, role) do update set freelancer_id = excluded.freelancer_id, joined_at = now();
  update pods set status = 'active' where id = p_pod_id and status = 'forming'
    and (select count(*) from pod_members where pod_id = p_pod_id) = 3;
  if f.user_id is not null then
    insert into notifications (user_id, type, title, body, href)
    values (f.user_id, 'system', 'You''ve joined ' || v_pod.name, replace(initcap(replace(p_role::text, '_', ' ')), 'Ops', 'Operations'), '/freelancer/pod');
  end if;
end $$;
revoke all on function public.set_pod_member(text, public.freelancer_role, text) from public, anon;
grant execute on function public.set_pod_member(text, public.freelancer_role, text) to authenticated;

create or replace function public.assign_pod_to_maker(p_pod_id text, p_maker_id text)
returns void language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if not exists (select 1 from maker_profiles where id = p_maker_id and verification_status = 'approved') then
    raise exception 'Only verified makers can be given a pod';
  end if;
  update pod_assignments set active = false, ended_at = now()
  where active and (maker_id = p_maker_id or pod_id = p_pod_id);
  insert into pod_assignments (pod_id, maker_id, assigned_by) values (p_pod_id, p_maker_id, auth.uid());
  select name into v_name from pods where id = p_pod_id;
  insert into notifications (user_id, type, title, body, href)
  select user_id, 'system', v_name || ' is now your pod', 'Meet your three-person team.', '/maker/pod'
  from maker_profiles where id = p_maker_id and user_id is not null;
end $$;
revoke all on function public.assign_pod_to_maker(text, text) from public, anon;
grant execute on function public.assign_pod_to_maker(text, text) to authenticated;

create or replace function public.create_pod(p_name text, p_store text default null, p_content text default null,
                                             p_finance text default null, p_maker_id text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_id text := 'pod_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if p_maker_id is not null and exists (select 1 from pod_assignments where maker_id = p_maker_id and active) then
    raise exception 'This maker already has a pod';
  end if;
  insert into pods (id, name, status, performance) values (v_id, p_name, 'forming', 0);
  if p_store is not null then perform set_pod_member(v_id, 'store_ops', p_store); end if;
  if p_content is not null then perform set_pod_member(v_id, 'content_reach', p_content); end if;
  if p_finance is not null then perform set_pod_member(v_id, 'finance_pricing', p_finance); end if;
  if p_maker_id is not null then perform assign_pod_to_maker(v_id, p_maker_id); end if;
  return v_id;
end $$;
revoke all on function public.create_pod(text, text, text, text, text) from public, anon;
grant execute on function public.create_pod(text, text, text, text, text) to authenticated;

-- Automatic pod: for each role, the active freelancer who isn't fully booked,
-- preferring fewer current pods, then "available" over "limited", then rating.
-- Mirrors matchPod() in src/lib/services/workspace.ts.
create or replace function public.auto_assign_pod(p_maker_id text) returns text
language plpgsql security definer set search_path = public as $$
declare
  m maker_profiles%rowtype;
  v_role public.freelancer_role;
  v_pick text;
  v_picks text[] := '{}';
  v_missing text[] := '{}';
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into m from maker_profiles where id = p_maker_id;
  if not found or m.verification_status <> 'approved' then raise exception 'Only verified makers can be given a pod'; end if;
  if exists (select 1 from pod_assignments where maker_id = p_maker_id and active) then raise exception 'This maker already has a pod'; end if;
  foreach v_role in array array['store_ops', 'content_reach', 'finance_pricing']::public.freelancer_role[] loop
    select f.id into v_pick from freelancer_profiles f
    where f.role = v_role and f.status = 'active' and f.availability <> 'full'
    order by (select count(*) from pod_members pm join pods p on p.id = pm.pod_id
              where pm.freelancer_id = f.id and p.status <> 'paused'),
             (f.availability <> 'available'), f.rating desc, f.id
    limit 1;
    if v_pick is null then
      v_missing := v_missing || replace(initcap(replace(v_role::text, '_', ' ')), 'Ops', 'Operations');
    end if;
    v_picks := v_picks || v_pick;
  end loop;
  if array_length(v_missing, 1) > 0 then
    raise exception 'No available % freelancer. Assign members manually.', array_to_string(v_missing, ', ');
  end if;
  return create_pod('Pod ' || split_part(coalesce((select name from shops where maker_id = p_maker_id), m.full_name), ' ', 1),
                    v_picks[1], v_picks[2], v_picks[3], p_maker_id);
end $$;
revoke all on function public.auto_assign_pod(text) from public, anon;
grant execute on function public.auto_assign_pod(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Tasks: notifications, completed count
-- ---------------------------------------------------------------------------
create or replace function public.on_task_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_pod text;
begin
  select name into v_pod from pods where id = new.pod_id;
  if new.assignee_id is not null and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    insert into notifications (user_id, type, title, body, href)
    select f.user_id, 'task', 'New task: ' || new.title, coalesce(v_pod, ''), '/freelancer/tasks'
    from freelancer_profiles f where f.id = new.assignee_id and f.user_id is not null and f.user_id is distinct from auth.uid();
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'in_review' then
      insert into notifications (user_id, type, title, body, href)
      select m.user_id, 'task', new.title || ' is ready for review', 'Your pod moved this task to review.', '/maker/tasks'
      from maker_profiles m where m.id = new.maker_id and m.user_id is not null;
    end if;
    if new.status = 'completed' and new.assignee_id is not null then
      update freelancer_profiles set completed_tasks = completed_tasks + 1 where id = new.assignee_id;
    elsif old.status = 'completed' and new.assignee_id is not null then
      update freelancer_profiles set completed_tasks = greatest(0, completed_tasks - 1) where id = new.assignee_id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists tasks_notify on public.tasks;
create trigger tasks_notify after insert or update on public.tasks
  for each row execute function public.on_task_change();

-- Deadline reminders: called when a signed-in user loads notifications.
create or replace function public.refresh_deadline_notifications() returns void
language plpgsql security definer set search_path = public as $$
declare v_days int := 2;
begin
  insert into notifications (user_id, type, title, body, href, dedupe_key)
  select auth.uid(), 'deadline',
    case when t.due_date < current_date then 'Due date passed: ' else 'Due soon: ' end || t.title,
    'Deadline ' || to_char(t.due_date, 'DD Mon'), '/freelancer/tasks', 'due:' || t.id || ':' || t.due_date
  from tasks t join freelancer_profiles f on f.id = t.assignee_id
  where f.user_id = auth.uid() and t.status <> 'completed' and t.due_date is not null
    and t.due_date <= current_date + v_days
  on conflict do nothing;
end $$;
revoke all on function public.refresh_deadline_notifications() from public, anon;
grant execute on function public.refresh_deadline_notifications() to authenticated;

-- ---------------------------------------------------------------------------
-- Starter kits: stamp who ticked a step, roll up kit status, publish the shop
-- ---------------------------------------------------------------------------
create or replace function public.stamp_starter_kit_item() returns trigger
language plpgsql as $$
begin
  if new.completed and not old.completed then
    new.completed_at := now();
    new.completed_by := auth.uid();
  elsif not new.completed then
    new.completed_at := null;
    new.completed_by := null;
  end if;
  return new;
end $$;
drop trigger if exists starter_kit_items_stamp on public.starter_kit_items;
create trigger starter_kit_items_stamp before update on public.starter_kit_items
  for each row execute function public.stamp_starter_kit_item();

create or replace function public.rollup_starter_kit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k starter_kits%rowtype;
  v_done boolean;
  v_published boolean;
begin
  select * into k from starter_kits where id = new.kit_id;
  select bool_and(completed), bool_or(step = 8 and completed) into v_done, v_published
  from starter_kit_items where kit_id = new.kit_id;
  update starter_kits set status = case when v_done then 'completed' else 'in_progress' end where id = k.id;
  update shops set is_published = coalesce(v_published, false) where maker_id = k.maker_id;
  if v_done and k.status <> 'completed' then
    insert into notifications (user_id, type, title, body, href)
    select user_id, 'system', 'Your store has launched', 'All eight starter kit steps are complete.', '/maker'
    from maker_profiles where id = k.maker_id and user_id is not null;
  end if;
  return new;
end $$;
drop trigger if exists starter_kit_items_rollup on public.starter_kit_items;
create trigger starter_kit_items_rollup after update of completed on public.starter_kit_items
  for each row execute function public.rollup_starter_kit();

-- ---------------------------------------------------------------------------
-- Orders: status updates refuse cancelled orders (cancel_order handles cancelling)
-- ---------------------------------------------------------------------------
create or replace function public.update_order_status(p_order_id text, p_status public.order_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  if not (is_admin() or exists (select 1 from order_items where order_id = p_order_id and maker_id = my_maker_id())) then
    raise exception 'Not allowed';
  end if;
  select * into o from orders where id = p_order_id for update;
  if o.status = 'cancelled' then raise exception 'This order was cancelled'; end if;
  if p_status = 'cancelled' then raise exception 'Use cancel_order to cancel an order'; end if;
  update orders set status = p_status,
    payment_status = case when p_status = 'delivered' and payment_method = 'cod' then 'paid'::payment_status else payment_status end
  where id = p_order_id;
  insert into order_status_history (order_id, status, note, changed_by) values (p_order_id, p_status, p_note, auth.uid());
  if o.customer_id is not null then
    insert into notifications (user_id, type, title, body, href)
    values (o.customer_id, 'order', 'Order ' || o.order_number || ' is ' || p_status::text,
            case when p_status = 'delivered' then 'You can now review what you bought.' else coalesce(p_note, 'Track it any time from your orders.') end,
            '/orders/' || o.id);
  end if;
end $$;
grant execute on function public.update_order_status(text, public.order_status, text) to authenticated;

-- Simulated payouts now also tell the maker. No real money moves.
create or replace function public.simulate_payout(p_split_id text, p_status public.payout_status default 'paid')
returns void language plpgsql security definer set search_path = public as $$
declare s revenue_splits%rowtype; v_number text;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into s from revenue_splits where id = p_split_id for update;
  if not found then raise exception 'Transaction not found'; end if;
  select order_number into v_number from orders where id = s.order_id;
  if exists (select 1 from orders where id = s.order_id and status = 'cancelled') then
    raise exception 'This order was cancelled, so there is nothing to pay out.';
  end if;
  update revenue_splits set payout_status = p_status where id = p_split_id;
  insert into payout_transactions (revenue_split_id, recipient_type, recipient_id, amount, status, reference, paid_at)
  values (s.id, 'maker', s.maker_id, s.maker_share, p_status, 'SIM-' || upper(substr(md5(random()::text), 1, 8)),
          case when p_status = 'paid' then now() end);
  if s.pod_id is not null then
    insert into payout_transactions (revenue_split_id, recipient_type, recipient_id, amount, status, reference, paid_at)
    values (s.id, 'pod', s.pod_id, s.pod_share, p_status, 'SIM-' || upper(substr(md5(random()::text), 1, 8)),
            case when p_status = 'paid' then now() end);
  end if;
  if p_status = 'paid' then
    insert into notifications (user_id, type, title, body, href)
    select user_id, 'system', 'Payout marked paid (simulated)',
      '₹' || s.maker_share || ' for order ' || v_number || '. No real money moves in the prototype.', '/maker/earnings'
    from maker_profiles where id = s.maker_id and user_id is not null;
  end if;
end $$;
grant execute on function public.simulate_payout(text, public.payout_status) to authenticated;

-- ---------------------------------------------------------------------------
-- Extra read access for pods: their maker's orders, ledger rows and pod payouts
-- ---------------------------------------------------------------------------
drop policy if exists "orders: pod reads" on public.orders;
create policy "orders: pod reads" on public.orders for select using (order_in_my_pods(id));
drop policy if exists "order_items: pod reads" on public.order_items;
create policy "order_items: pod reads" on public.order_items for select using (order_in_my_pods(order_id));
drop policy if exists "order_status_history: pod reads" on public.order_status_history;
create policy "order_status_history: pod reads" on public.order_status_history for select using (order_in_my_pods(order_id));
drop policy if exists "revenue_splits: pod reads" on public.revenue_splits;
create policy "revenue_splits: pod reads" on public.revenue_splits for select using (pod_id in (select my_pod_ids()));
drop policy if exists "payout_transactions: pod reads" on public.payout_transactions;
create policy "payout_transactions: pod reads" on public.payout_transactions for select
  using (recipient_type = 'pod' and recipient_id in (select my_pod_ids()));

-- ---------------------------------------------------------------------------
-- Deliverables: private bucket, readable by the pod (folder = pod id) and admins
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('task-deliverables', 'task-deliverables', false) on conflict (id) do nothing;
drop policy if exists "deliverables: pod reads" on storage.objects;
create policy "deliverables: pod reads" on storage.objects for select to authenticated
  using (bucket_id = 'task-deliverables' and ((storage.foldername(name))[1] in (select public.my_pod_ids()) or public.is_admin()));
drop policy if exists "deliverables: pod uploads" on storage.objects;
create policy "deliverables: pod uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'task-deliverables' and ((storage.foldername(name))[1] in (select public.my_pod_ids()) or public.is_admin()));

grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- Choosing a role after sign-up (e.g. Google sign-ups start as customers).
-- A customer may become a maker or freelancer once; never an admin.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin()
     and coalesce(current_setting('swakriti.role_change', true), '') <> 'on' then
    raise exception 'Only an admin can change roles';
  end if;
  return new;
end $$;

create or replace function public.choose_account_role(p_role public.user_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_role not in ('maker', 'freelancer') then raise exception 'Choose maker or freelancer'; end if;
  perform set_config('swakriti.role_change', 'on', true);
  update profiles set role = p_role where id = auth.uid() and role = 'customer';
  if not found then raise exception 'Your account already has a role. Write to Swakriti to change it.'; end if;
  perform set_config('swakriti.role_change', '', true);
end $$;
revoke all on function public.choose_account_role(public.user_role) from public, anon;
grant execute on function public.choose_account_role(public.user_role) to authenticated;
