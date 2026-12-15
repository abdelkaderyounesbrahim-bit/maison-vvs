-- Save product details, variants, featured state, and ordered gallery in one transaction.
create or replace function public.admin_save_product(
  p_product_id uuid, p_name text, p_slug text, p_price integer,
  p_compare_at_price integer, p_description text, p_category_id uuid,
  p_is_featured boolean, p_variants jsonb, p_image_urls jsonb
) returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_variant jsonb;
  v_url jsonb;
  v_size text;
  v_color text;
  v_index integer := 0;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_product_id is null
     or p_name is null or length(trim(p_name)) < 2 or length(p_name) > 140
     or p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug) > 160
     or p_price is null or p_price < 0
     or (p_compare_at_price is not null and p_compare_at_price <= p_price)
     or (p_description is not null and length(p_description) > 10000)
     or p_variants is null or jsonb_typeof(p_variants) <> 'array' or jsonb_array_length(p_variants) > 100
     or p_image_urls is null or jsonb_typeof(p_image_urls) <> 'array' or jsonb_array_length(p_image_urls) > 8 then
    raise exception 'Invalid product details';
  end if;
  for v_url in select value from jsonb_array_elements(p_image_urls)
  loop
    if jsonb_typeof(v_url) <> 'string' or length(v_url #>> '{}') > 2048 then
      raise exception 'Invalid product image URL';
    end if;
  end loop;

  update public.products
  set name = trim(p_name), slug = p_slug, price = p_price,
      compare_at_price = p_compare_at_price,
      description = nullif(trim(coalesce(p_description, '')), ''),
      category_id = p_category_id, is_featured = coalesce(p_is_featured, false),
      image_url = case when jsonb_array_length(p_image_urls) = 0 then null else p_image_urls->>0 end,
      updated_at = now()
  where id = p_product_id;
  if not found then raise exception 'Product not found'; end if;

  delete from public.product_variants where product_id = p_product_id;
  for v_variant in select value from jsonb_array_elements(p_variants)
  loop
    if jsonb_typeof(v_variant) <> 'object'
       or (v_variant ? 'size' and jsonb_typeof(v_variant->'size') not in ('string', 'null'))
       or (v_variant ? 'color' and jsonb_typeof(v_variant->'color') not in ('string', 'null')) then
      raise exception 'Invalid product variant';
    end if;
    v_size := nullif(trim(coalesce(v_variant->>'size', '')), '');
    v_color := nullif(trim(coalesce(v_variant->>'color', '')), '');
    if length(coalesce(v_size, '')) > 40 or length(coalesce(v_color, '')) > 60
       or (v_size is null and v_color is null) then
      raise exception 'Invalid product variant options';
    end if;
    insert into public.product_variants(product_id, size, color, is_available)
    values (p_product_id, v_size, v_color, true);
  end loop;

  delete from public.product_images where product_id = p_product_id;
  for v_url in select value from jsonb_array_elements(p_image_urls) with ordinality as images(value, image_position) where image_position > 1
  loop
    v_index := v_index + 1;
    insert into public.product_images(product_id, image_url, sort_order)
    values (p_product_id, v_url #>> '{}', v_index);
  end loop;
end;
$$;
revoke all on function public.admin_save_product(uuid, text, text, integer, integer, text, uuid, boolean, jsonb, jsonb)
  from public, anon;
grant execute on function public.admin_save_product(uuid, text, text, integer, integer, text, uuid, boolean, jsonb, jsonb)
  to authenticated;
