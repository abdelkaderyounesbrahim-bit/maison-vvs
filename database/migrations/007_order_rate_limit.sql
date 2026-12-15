-- Database-backed rate limiting for public checkout submissions.
-- Only the server-side service role can invoke the limiter or inspect its keys.
create table if not exists public.order_request_limits (
  fingerprint text primary key check (length(fingerprint) = 64),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0),
  updated_at timestamptz not null default now()
);
alter table public.order_request_limits enable row level security;

create or replace function public.check_order_rate_limit(p_fingerprint text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_count integer;
begin
  if p_fingerprint is null or length(p_fingerprint) <> 64 then
    raise exception 'Invalid rate limit fingerprint';
  end if;
  insert into public.order_request_limits(fingerprint, window_started_at, request_count, updated_at)
  values (p_fingerprint, v_now, 1, v_now)
  on conflict (fingerprint) do update
    set window_started_at = case
          when public.order_request_limits.window_started_at < v_now - interval '15 minutes' then v_now
          else public.order_request_limits.window_started_at end,
        request_count = case
          when public.order_request_limits.window_started_at < v_now - interval '15 minutes' then 1
          else public.order_request_limits.request_count + 1 end,
        updated_at = v_now
  returning request_count into v_count;
  return v_count <= 5;
end;
$$;
revoke all on function public.check_order_rate_limit(text) from public, anon, authenticated;
grant execute on function public.check_order_rate_limit(text) to service_role;

-- Periodically remove old fingerprints; this statement can be run manually
-- from Supabase SQL Editor when the table grows.
create index if not exists order_request_limits_updated_idx
  on public.order_request_limits(updated_at);
