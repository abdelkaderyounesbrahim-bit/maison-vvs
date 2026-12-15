alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check(status in ('new','confirmed','cancelled'));

create index if not exists orders_status_created_idx on public.orders(status,created_at desc);
create index if not exists product_images_product_sort_idx on public.product_images(product_id,sort_order);

create policy "Admin can delete product images" on public.product_images for delete using(public.is_admin());
create policy "Admin can delete variants" on public.product_variants for delete using(public.is_admin());

create or replace function public.prevent_second_admin()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  perform pg_advisory_xact_lock(72819461);
  if exists (select 1 from public.admin_users where id <> new.id) then
    raise exception 'Only one administrator is allowed';
  end if;
  return new;
end;
$$;

create or replace function public.create_customer_order(
  p_customer_name text, p_phone text, p_wilaya text, p_commune text, p_address text, p_items jsonb
) returns bigint
language plpgsql security definer set search_path=public
as $$
declare
  v_order_id uuid; v_order_number bigint; v_subtotal bigint := 0; v_item jsonb;
  v_product public.products%rowtype; v_quantity integer; v_size text; v_color text;
  v_has_variants boolean;
begin
  if length(trim(p_customer_name)) < 3 or length(p_customer_name) > 120
     or length(trim(p_phone)) < 8 or length(p_phone) > 20
     or length(trim(p_wilaya)) = 0 or length(p_wilaya) > 120
     or length(trim(p_commune)) = 0 or length(p_commune) > 120
     or length(trim(p_address)) = 0 or length(p_address) > 300 then
    raise exception 'Invalid customer information';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Invalid order items';
  end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > 20 then raise exception 'Invalid quantity'; end if;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true for share;
    if not found then raise exception 'Product unavailable'; end if;
    v_size := nullif(left(coalesce(v_item->>'size',''),40),'');
    v_color := nullif(left(coalesce(v_item->>'color',''),60),'');
    select exists(select 1 from public.product_variants where product_id=v_product.id and is_available) into v_has_variants;
    if v_has_variants and not exists(select 1 from public.product_variants where product_id=v_product.id and is_available and size is not distinct from v_size and color is not distinct from v_color) then
      raise exception 'Selected product option is unavailable';
    end if;
    v_subtotal := v_subtotal + (v_product.price * v_quantity);
    if v_subtotal > 2000000000 then raise exception 'Order total too high'; end if;
  end loop;
  insert into public.orders(customer_name,phone,wilaya,commune,address,subtotal,delivery_fee,total_amount,delivery_confirmation,status)
  values(trim(p_customer_name),trim(p_phone),trim(p_wilaya),trim(p_commune),trim(p_address),v_subtotal,null,v_subtotal,'phone','new')
  returning id,order_number into v_order_id,v_order_number;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_quantity := (v_item->>'quantity')::integer;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true;
    v_size := nullif(left(coalesce(v_item->>'size',''),40),'');
    v_color := nullif(left(coalesce(v_item->>'color',''),60),'');
    insert into public.order_items(order_id,product_id,product_name,unit_price,quantity,size,color)
    values(v_order_id,v_product.id,v_product.name,v_product.price,v_quantity,v_size,v_color);
  end loop;
  return v_order_number;
end;
$$;
revoke all on function public.create_customer_order(text,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_customer_order(text,text,text,text,text,jsonb) to service_role;
