-- Validate customer-selected size and color against the currently available
-- variants stored for each product. Apply after 007_order_rate_limit.sql.
create or replace function public.create_customer_order(
  p_customer_name text,
  p_phone text,
  p_wilaya text,
  p_commune text,
  p_address text,
  p_items jsonb
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number bigint;
  v_subtotal bigint := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_size text;
  v_color text;
begin
  if p_customer_name is null or length(trim(p_customer_name)) < 3 or length(p_customer_name) > 120
     or p_phone is null or length(trim(p_phone)) < 8 or length(p_phone) > 20
     or p_wilaya is null or length(trim(p_wilaya)) = 0 or length(p_wilaya) > 120
     or p_commune is null or length(trim(p_commune)) = 0 or length(p_commune) > 120
     or p_address is null or length(trim(p_address)) = 0 or length(p_address) > 300 then
    raise exception 'Invalid customer information';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Invalid order items';
  end if;
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object'
       or coalesce(v_item->>'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
       or coalesce(v_item->>'quantity', '') !~ '^[0-9]+$' then
      raise exception 'Invalid order item';
    end if;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > 20 then
      raise exception 'Invalid quantity';
    end if;
    v_size := nullif(trim(coalesce(v_item->>'size', '')), '');
    v_color := nullif(trim(coalesce(v_item->>'color', '')), '');
    if length(coalesce(v_size, '')) > 40 or length(coalesce(v_color, '')) > 60 then
      raise exception 'Invalid product options';
    end if;
    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and is_active = true
    for share;
    if not found then raise exception 'Product unavailable'; end if;
    if exists (select 1 from public.product_variants pv where pv.product_id = v_product.id)
       and not exists (
         select 1 from public.product_variants pv
         where pv.product_id = v_product.id and pv.is_available = true
           and pv.size is not distinct from v_size
           and pv.color is not distinct from v_color
       ) then
      raise exception 'Selected product variant unavailable';
    end if;
    if not exists (select 1 from public.product_variants pv where pv.product_id = v_product.id)
       and (v_size is not null or v_color is not null) then
      raise exception 'Product does not have selectable variants';
    end if;
    v_subtotal := v_subtotal + (v_product.price * v_quantity);
    if v_subtotal > 2000000000 then raise exception 'Order total too high'; end if;
  end loop;

  insert into public.orders(
    customer_name, phone, wilaya, commune, address, subtotal,
    delivery_fee, total_amount, delivery_confirmation, status
  ) values (
    trim(p_customer_name), trim(p_phone), trim(p_wilaya), trim(p_commune),
    trim(p_address), v_subtotal, null, v_subtotal, 'phone', 'new'
  ) returning id, order_number into v_order_id, v_order_number;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    v_size := nullif(trim(coalesce(v_item->>'size', '')), '');
    v_color := nullif(trim(coalesce(v_item->>'color', '')), '');
    select * into v_product from public.products
    where id = (v_item->>'product_id')::uuid and is_active = true;
    insert into public.order_items(order_id, product_id, product_name, unit_price, quantity, size, color)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_quantity, v_size, v_color);
  end loop;
  return v_order_number;
end;
$$;
revoke all on function public.create_customer_order(text, text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_customer_order(text, text, text, text, text, jsonb)
  to service_role;
