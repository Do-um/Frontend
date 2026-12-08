-- Local prototype. The future public RPC must derive the caller from Supabase Auth.
create schema rental_test;

create function rental_test.create_rental(
  p_item_id bigint,
  p_user_id text,
  p_quantity integer,
  p_start_date date,
  p_end_date date,
  p_purpose text
)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  item public.rental_items%rowtype;
  rental_id bigint;
begin
  if p_quantity is null or p_quantity < 1
    or p_start_date is null or p_end_date is null
    or p_start_date < (now() at time zone 'Asia/Seoul')::date
    or p_end_date < p_start_date
    or nullif(btrim(p_purpose), '') is null then
    raise exception '대여 수량, 기간, 사유를 확인해 주세요.' using errcode = '22023';
  end if;

  -- Serialize all calls for this item before reading existing reservations.
  select * into item
  from public.rental_items
  where id = p_item_id
  for update;

  if not found then
    raise exception '대여 물품을 찾을 수 없습니다.' using errcode = 'P0002';
  end if;
  if item.status <> 'AVAILABLE' or p_end_date - p_start_date + 1 > item.max_rental_days then
    raise exception '대여 가능 상태와 최대 대여 기간을 확인해 주세요.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from generate_series(0, p_end_date - p_start_date) as days(day_offset)
    left join public.rentals as r
      on r.rental_item_id = p_item_id and r.status = 'RENTED'
      and p_start_date + days.day_offset between r.start_date and r.end_date
    group by days.day_offset
    having coalesce(sum(r.quantity), 0) + p_quantity > item.total_quantity
  ) then
    raise exception '선택한 기간의 대여 가능 수량이 부족합니다.' using errcode = 'P2001';
  end if;

  insert into public.rentals (rental_item_id, user_id, quantity, start_date, end_date, purpose, status)
  values (p_item_id, p_user_id, p_quantity, p_start_date, p_end_date, btrim(p_purpose), 'RENTED')
  returning id into rental_id;

  return rental_id;
end;
$$;

revoke execute on function rental_test.create_rental(bigint, text, integer, date, date, text) from public;
