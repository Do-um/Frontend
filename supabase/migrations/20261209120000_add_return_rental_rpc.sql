begin;

create function public.return_rental(p_rental_id bigint)
returns public.rentals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_user_id uuid := auth.uid();
  v_today date := (statement_timestamp() at time zone 'Asia/Seoul')::date;
  v_user public.users%rowtype;
  v_item_id bigint;
  v_rental public.rentals%rowtype;
begin
  if v_auth_user_id is null then
    raise exception '로그인이 필요합니다.' using errcode = '28000';
  end if;

  select u.* into v_user
  from public.users as u
  where u.auth_user_id = v_auth_user_id
    and u.role in ('ADMIN', 'DOUM_MEMBER', 'MEMBER', 'STAFF');

  if not found then
    raise exception '물품 대여 권한이 필요합니다.' using errcode = '42501';
  end if;

  select r.rental_item_id into v_item_id
  from public.rentals as r
  where r.id = p_rental_id;

  if not found then
    raise exception '대여 기록을 찾을 수 없습니다.' using errcode = 'P0002';
  end if;

  -- Lock the item before the rental, in the same order as create_rental.
  perform 1 from public.rental_items as i where i.id = v_item_id for update;

  select r.* into v_rental
  from public.rentals as r
  where r.id = p_rental_id
  for update;

  if v_user.role <> 'ADMIN' and v_rental.user_id is distinct from v_user.id::text then
    raise exception '본인의 대여 기록만 반납할 수 있습니다.' using errcode = '42501';
  end if;
  if v_rental.status <> 'RENTED' then
    raise exception '이미 반납된 대여 기록입니다.' using errcode = 'P2002';
  end if;

  update public.rentals as r
  set status = 'RETURNED', returned_at = now()
  where r.id = p_rental_id
  returning * into v_rental;

  -- Keep the current-day count used by the public item list in sync.
  update public.rental_items as i
  set available_quantity = greatest(i.total_quantity - (
    select coalesce(sum(r.quantity), 0)
    from public.rentals as r
    where r.rental_item_id = v_item_id
      and r.status = 'RENTED'
      and v_today between r.start_date and r.end_date
  ), 0)
  where i.id = v_item_id;

  return v_rental;
end;
$$;

revoke execute on function public.return_rental(bigint) from public, anon, authenticated, service_role;
-- Expand step: the old direct update path keeps working until the contract migration.
grant execute on function public.return_rental(bigint) to authenticated;

commit;
