create policy "Admin can read own admin record"
on public.admin_users for select to authenticated
using (id = auth.uid());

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
drop trigger if exists one_admin_only on public.admin_users;
create trigger one_admin_only before insert on public.admin_users
for each row execute function public.prevent_second_admin();
