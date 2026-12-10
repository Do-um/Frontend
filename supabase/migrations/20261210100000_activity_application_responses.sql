-- 활동신청: Google Form links → in-site responses (참여/불참 + 메모), one response per member per application.
-- activity_applications was introduced in 20261209150000 and only the unreleased lounge UI used form_url.
begin;

-- Works whether or not the activity_applications part of 20261209150000 was applied.
create table if not exists public.activity_applications (
  id bigserial primary key,
  category varchar(20) not null check (category in ('MT', 'CONTINUE', 'GATHERING', 'STAFF', 'VOLUNTEER', 'ETC')),
  title varchar(200) not null check (char_length(btrim(title)) > 0),
  description text not null default '',
  deadline date null,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_applications_created_at on public.activity_applications(created_at desc);

alter table public.activity_applications enable row level security;

revoke all on table public.activity_applications from anon, authenticated;
grant select, insert, update, delete on table public.activity_applications to authenticated;
grant usage on sequence public.activity_applications_id_seq to authenticated;

drop policy if exists "activity applications member read" on public.activity_applications;
create policy "activity applications member read"
on public.activity_applications
for select
to authenticated
using (public.is_doum_member());

drop policy if exists "activity applications admin write" on public.activity_applications;
create policy "activity applications admin write"
on public.activity_applications
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

alter table public.activity_applications drop column if exists form_url;
alter table public.activity_applications add column if not exists memo_guide text not null default '';

create or replace function public.is_activity_application_open(p_application_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.activity_applications
    where id = p_application_id
      and (deadline is null or deadline >= (now() at time zone 'Asia/Seoul')::date)
  )
$$;

revoke all on function public.is_activity_application_open(bigint) from public, anon;
grant execute on function public.is_activity_application_open(bigint) to authenticated;

create table if not exists public.activity_application_responses (
  id bigserial primary key,
  application_id bigint not null references public.activity_applications(id) on delete cascade,
  user_id bigint not null default public.current_public_user_id() references public.users(id) on delete cascade,
  attending boolean not null,
  memo text not null default '' check (char_length(memo) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (application_id, user_id)
);

create index if not exists idx_activity_application_responses_created_at
on public.activity_application_responses(created_at);

alter table public.activity_application_responses enable row level security;

revoke all on table public.activity_application_responses from anon, authenticated;
grant select, insert, update, delete on table public.activity_application_responses to authenticated;
grant usage on sequence public.activity_application_responses_id_seq to authenticated;

drop policy if exists "activity responses own or admin read" on public.activity_application_responses;
create policy "activity responses own or admin read"
on public.activity_application_responses
for select
to authenticated
using (public.is_admin() or user_id = public.current_public_user_id());

drop policy if exists "activity responses member insert" on public.activity_application_responses;
create policy "activity responses member insert"
on public.activity_application_responses
for insert
to authenticated
with check (
  public.is_doum_member()
  and user_id = public.current_public_user_id()
  and public.is_activity_application_open(application_id)
);

drop policy if exists "activity responses member update" on public.activity_application_responses;
create policy "activity responses member update"
on public.activity_application_responses
for update
to authenticated
using (public.is_doum_member() and user_id = public.current_public_user_id())
with check (
  user_id = public.current_public_user_id()
  and public.is_activity_application_open(application_id)
);

drop policy if exists "activity responses own or admin delete" on public.activity_application_responses;
create policy "activity responses own or admin delete"
on public.activity_application_responses
for delete
to authenticated
using (public.is_admin() or (public.is_doum_member() and user_id = public.current_public_user_id()));

-- Keep updated_at server-side so members cannot forge submission times.
create or replace function public.touch_activity_application_response()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.application_id := old.application_id;
    new.user_id := old.user_id;
  else
    new.created_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_touch_activity_application_response on public.activity_application_responses;
create trigger trg_touch_activity_application_response
before insert or update on public.activity_application_responses
for each row execute function public.touch_activity_application_response();

-- Retention: responses (member names) and applications older than 6 months. Scheduled by the pg_cron migration.
create or replace function public.purge_old_activity_applications()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.activity_application_responses where created_at < now() - interval '6 months';
  delete from public.activity_applications where created_at < now() - interval '6 months';
$$;

revoke all on function public.purge_old_activity_applications() from public, anon, authenticated;

commit;
