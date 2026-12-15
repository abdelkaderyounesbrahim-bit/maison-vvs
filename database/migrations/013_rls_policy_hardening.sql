-- Tighten the public catalog policies and make the admin helper SECURITY INVOKER.
-- Authenticated access to the catalog is limited to the registered single administrator.
create or replace function public.is_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where id = (select auth.uid())
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant select on table public.admin_users to anon, authenticated, service_role;

drop policy if exists "Admin can read own admin record" on public.admin_users;
create policy "Admin can read own admin record"
on public.admin_users for select to authenticated
using (id = (select auth.uid()));

drop policy if exists "Public read active categories" on public.categories;
create policy "Public read active categories"
on public.categories for select to anon using (is_active);
drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories"
on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete categories" on public.categories;

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products"
on public.products for select to anon using (is_active);
drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products"
on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete products" on public.products;

drop policy if exists "Public read product images" on public.product_images;
create policy "Public read product images"
on public.product_images for select to anon
using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
drop policy if exists "Admin manage product images" on public.product_images;
create policy "Admin manage product images"
on public.product_images for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin can delete product images" on public.product_images;

drop policy if exists "Public read product variants" on public.product_variants;
create policy "Public read product variants"
on public.product_variants for select to anon
using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
drop policy if exists "Admin manage variants" on public.product_variants;
create policy "Admin manage variants"
on public.product_variants for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin can delete variants" on public.product_variants;

drop policy if exists "Admin read orders" on public.orders;
create policy "Admin read orders"
on public.orders for select to authenticated using (public.is_admin());
drop policy if exists "Admin update orders" on public.orders;
create policy "Admin update orders"
on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin read order items" on public.order_items;
drop policy if exists "Admin manage order items" on public.order_items;
create policy "Admin manage order items"
on public.order_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
