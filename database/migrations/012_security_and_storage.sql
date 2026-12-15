-- Harden SECURITY DEFINER helpers and provision the public product image bucket.
-- Authorization for all application tables remains enforced by RLS.
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;
revoke all on function public.prevent_second_admin() from public, anon, authenticated;

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public can view product photos"
on storage.objects for select
using (bucket_id = 'product-images');

create policy "Admin uploads product photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.admin_users where id = (select auth.uid()))
);

create policy "Admin updates product photos"
on storage.objects for update to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.admin_users where id = (select auth.uid()))
)
with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.admin_users where id = (select auth.uid()))
);

create policy "Admin deletes product photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.admin_users where id = (select auth.uid()))
);
