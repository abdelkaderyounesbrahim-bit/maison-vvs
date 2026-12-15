-- Delivery fees are entered only after the store confirms them with the customer.
alter table public.orders
  add column if not exists admin_note text;

alter table public.orders
  drop constraint if exists orders_delivery_fee_check;
alter table public.orders
  add constraint orders_delivery_fee_check
  check (delivery_fee is null or (delivery_fee >= 0 and delivery_fee <= 2000000));

alter table public.orders
  drop constraint if exists orders_total_matches_delivery_check;
alter table public.orders
  add constraint orders_total_matches_delivery_check
  check (total_amount = subtotal + coalesce(delivery_fee, 0));

-- The existing admin update policy from 001_initial_schema.sql authorizes this
-- update only when the authenticated user is registered in admin_users.
