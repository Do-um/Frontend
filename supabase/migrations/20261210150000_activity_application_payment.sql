-- 활동신청 입금: an application (or template) can require payment to a shown account; admins mark each
-- response as paid. Members can never set the paid flag themselves.
begin;

alter table public.activity_applications
  add column if not exists payment_required boolean not null default false,
  add column if not exists payment_account varchar(200) not null default '',
  add column if not exists payment_amount integer null check (payment_amount is null or payment_amount between 0 and 10000000);

alter table public.activity_applications drop constraint if exists activity_applications_payment_account_check;
alter table public.activity_applications
  add constraint activity_applications_payment_account_check
  check (not payment_required or char_length(btrim(payment_account)) > 0);

alter table public.activity_application_templates
  add column if not exists payment_required boolean not null default false,
  add column if not exists payment_account varchar(200) not null default '',
  add column if not exists payment_amount integer null check (payment_amount is null or payment_amount between 0 and 10000000);

alter table public.activity_application_responses
  add column if not exists payment_confirmed boolean not null default false;

-- Replaces the 20261210100000 version: also pins payment_confirmed for non-admins, and an admin
-- marking payment does not move the member's submission time.
create or replace function public.touch_activity_application_response()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.application_id := old.application_id;
    new.user_id := old.user_id;
    if not public.is_admin() then
      new.payment_confirmed := old.payment_confirmed;
    end if;
    if (new.attending, new.memo, new.answers, new.student_id) is not distinct from
      (old.attending, old.memo, old.answers, old.student_id) then
      new.updated_at := old.updated_at;
    else
      new.updated_at := now();
    end if;
  else
    new.created_at := now();
    new.updated_at := now();
    if not public.is_admin() then
      new.payment_confirmed := false;
    end if;
  end if;
  return new;
end;
$$;

-- Admins have no direct UPDATE policy on responses; this is their only write to a member's response.
create or replace function public.set_activity_response_payment(p_response_id bigint, p_confirmed boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  update public.activity_application_responses
  set payment_confirmed = coalesce(p_confirmed, false)
  where id = p_response_id;

  if not found then
    raise exception '신청을 찾을 수 없습니다.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.set_activity_response_payment(bigint, boolean) from public, anon;
grant execute on function public.set_activity_response_payment(bigint, boolean) to authenticated;

commit;
