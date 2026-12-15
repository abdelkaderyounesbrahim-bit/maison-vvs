create or replace function public.prevent_second_admin()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  if (select count(*) from public.admin_users) >= 1 then
    raise exception 'Only one administrator is allowed';
  end if;
  return new;
end;
$$;
drop trigger if exists one_admin_only on public.admin_users;
create trigger one_admin_only before insert on public.admin_users
for each row execute function public.prevent_second_admin();

create policy "Admin delete products" on public.products for delete using(public.is_admin());
create policy "Admin delete categories" on public.categories for delete using(public.is_admin());
