-- Explicit PostgREST permissions for projects where automatic grants are disabled.
-- Row Level Security remains the authorization boundary for every table below.
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.categories, public.products, public.product_images, public.product_variants to anon;
grant select, insert, update, delete on table public.categories, public.products, public.product_images, public.product_variants to authenticated;
grant select on table public.admin_users to authenticated;
grant select, update on table public.orders to authenticated;
grant select, insert, update, delete on table public.order_items to authenticated;
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
