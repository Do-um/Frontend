-- Contract step: create_rental is the only write path for new reservations.
begin;

drop policy if exists "rentals own insert" on public.rentals;
revoke insert on table public.rentals from authenticated;

commit;
