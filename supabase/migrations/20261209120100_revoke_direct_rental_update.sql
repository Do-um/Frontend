-- Contract step: return_rental is the only write path for returns.
begin;

drop policy if exists "rentals own update" on public.rentals;
revoke update on table public.rentals from authenticated;

commit;
