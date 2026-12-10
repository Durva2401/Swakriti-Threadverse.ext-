-- Swakriti 0003: Razorpay (UPI / Google Pay, cards, netbanking).
-- Safe to run on a database that already has 0001 + 0002 applied.

alter table public.payments add column if not exists gateway_order_id text;
alter table public.payments add column if not exists gateway_payment_id text;
create unique index if not exists payments_gateway_payment_idx on public.payments (gateway_payment_id) where gateway_payment_id is not null;
create index if not exists payments_gateway_order_idx on public.payments (gateway_order_id);

-- place_order now accepts 'razorpay' (payment stays pending until verified on the server).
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

-- Called by the server (service role) after creating the Razorpay order.
create or replace function public.attach_gateway_order(p_order_id text, p_gateway_order_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update payments set gateway_order_id = p_gateway_order_id
  where order_id = p_order_id and provider = 'razorpay' and status = 'pending';
  if not found then raise exception 'No pending Razorpay payment for this order'; end if;
end $$;

-- Called by the server (service role) ONLY after the Razorpay signature has been verified.
create or replace function public.confirm_razorpay_payment(p_order_id text, p_gateway_order_id text, p_gateway_payment_id text)
returns void language plpgsql security definer set search_path = public as $$
declare v_order orders%rowtype;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.payment_status = 'paid' then return; end if; -- idempotent (verify + webhook)
  if v_order.status = 'cancelled' then raise exception 'Order was cancelled before payment completed'; end if;
  update payments set status = 'paid', gateway_payment_id = p_gateway_payment_id, reference = p_gateway_payment_id
  where order_id = p_order_id and provider = 'razorpay' and gateway_order_id = p_gateway_order_id;
  if not found then raise exception 'Payment does not match this order'; end if;
  update orders set payment_status = 'paid' where id = p_order_id;
  insert into order_status_history (order_id, status, note) values (p_order_id, v_order.status, 'Payment received via Razorpay');
  insert into notifications (user_id, type, title, body, href)
  values (v_order.customer_id, 'order', 'Order placed: ' || v_order.order_number, 'Payment received. Thank you for supporting independent makers.', '/orders/' || p_order_id);
end $$;

-- Server only: these must never be callable from the browser.
revoke all on function public.attach_gateway_order(text, text) from public, anon, authenticated;
revoke all on function public.confirm_razorpay_payment(text, text, text) from public, anon, authenticated;
grant execute on function public.attach_gateway_order(text, text) to service_role;
grant execute on function public.confirm_razorpay_payment(text, text, text) to service_role;
