begin;

create function public.create_rental(
  p_item_id bigint,
  p_quantity integer,
  p_start_date date,
  p_end_date date,
  p_purpose text
)
returns public.rentals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_user_id uuid := auth.uid();
  v_today date := (statement_timestamp() at time zone 'Asia/Seoul')::date;
  v_user_id bigint;
  v_item public.rental_items%rowtype;
  v_rental public.rentals%rowtype;
begin
  if v_auth_user_id is null then
    raise exception '로그인이 필요합니다.' using errcode = '28000';
  end if;

  select u.id into v_user_id
  from public.users as u
  where u.auth_user_id = v_auth_user_id
    and u.role in ('ADMIN', 'DOUM_MEMBER', 'MEMBER', 'STAFF');

  if not found then
    raise exception '물품 대여 권한이 필요합니다.' using errcode = '42501';
  end if;

  if p_item_id is null
    or p_quantity is null or p_quantity < 1
    or p_start_date is null or p_end_date is null
    or not isfinite(p_start_date) or not isfinite(p_end_date)
    or p_start_date < v_today or p_end_date < p_start_date
    or nullif(btrim(p_purpose), '') is null then
    raise exception '대여 물품, 수량, 기간, 사유를 확인해 주세요.' using errcode = '22023';
  end if;

  select i.* into v_item
  from public.rental_items as i
  where i.id = p_item_id
  for update;

  if not found then
    raise exception '대여 물품을 찾을 수 없습니다.' using errcode = 'P0002';
  end if;
  if v_item.status <> 'AVAILABLE'
    or p_end_date - p_start_date >= v_item.max_rental_days then
    raise exception '대여 가능 상태와 최대 대여 기간을 확인해 주세요.' using errcode = '22023';
  end if;

  -- Read reservations in a separate statement after acquiring the item lock.
  if exists (
    select 1
    from generate_series(0, p_end_date - p_start_date) as days(day_offset)
    left join public.rentals as r
      on r.rental_item_id = p_item_id
      and r.status = 'RENTED'
      and p_start_date + days.day_offset between r.start_date and r.end_date
    group by days.day_offset
    having coalesce(sum(r.quantity), 0) + p_quantity > v_item.total_quantity
  ) then
    raise exception '선택한 기간의 대여 가능 수량이 부족합니다.' using errcode = 'P2001';
  end if;

  insert into public.rentals (rental_item_id, user_id, quantity, start_date, end_date, purpose, status)
  values (p_item_id, v_user_id::text, p_quantity, p_start_date, p_end_date, btrim(p_purpose), 'RENTED')
  returning * into v_rental;

  -- Keep the current-day count used by the public item list in sync.
  update public.rental_items as i
  set available_quantity = greatest(v_item.total_quantity - (
    select coalesce(sum(r.quantity), 0)
    from public.rentals as r
    where r.rental_item_id = p_item_id
      and r.status = 'RENTED'
      and v_today between r.start_date and r.end_date
  ), 0)
  where i.id = p_item_id;

  return v_rental;
end;
$$;

-- Open caller permissions only with role provisioning and write-path cutover.
revoke execute on function public.create_rental(bigint, integer, date, date, text)
  from public, anon, authenticated, service_role;

commit;
