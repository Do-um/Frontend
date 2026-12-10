-- 회원 명단: the roster Excel is parsed in the admin's browser; only 이름, 학과, 학번 reach the DB RPC.
-- The full 8-digit 학번 is never stored: the RPC keeps its 3rd–4th digits plus a keyed HMAC used only to
-- recognise the same person across semesters (cumulative member count).
begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- Server-only HMAC key. No client role can reach this schema.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.club_member_hmac_key (
  id boolean primary key default true check (id),
  secret bytea not null default extensions.gen_random_bytes(32)
);
insert into private.club_member_hmac_key default values on conflict (id) do nothing;
revoke all on table private.club_member_hmac_key from public, anon, authenticated;

create table if not exists public.club_members (
  id bigserial primary key,
  semester varchar(6) not null check (semester ~ '^[0-9]{4}-[12]$'),
  name varchar(50) not null check (char_length(btrim(name)) between 1 and 50),
  department varchar(100) not null check (char_length(btrim(department)) between 1 and 100),
  entry_year char(2) not null check (entry_year ~ '^[0-9]{2}$'),
  student_key char(64) not null check (student_key ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (semester, student_key)
);

create index if not exists idx_club_members_student_key on public.club_members(student_key);

alter table public.club_members enable row level security;

-- Writes go through replace_club_members only.
revoke all on table public.club_members from anon, authenticated;
grant select, delete on table public.club_members to authenticated;

drop policy if exists "club members admin read" on public.club_members;
create policy "club members admin read"
on public.club_members
for select
to authenticated
using (public.is_admin());

drop policy if exists "club members admin delete" on public.club_members;
create policy "club members admin delete"
on public.club_members
for delete
to authenticated
using (public.is_admin());

-- Replaces one semester's roster atomically: any invalid row aborts and keeps the previous roster.
create or replace function public.replace_club_members(p_semester text, p_members jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer;
  hmac_key bytea;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  if coalesce(p_semester, '') !~ '^[0-9]{4}-[12]$'
    or jsonb_typeof(p_members) is distinct from 'array'
    or jsonb_array_length(p_members) > 3000 then
    raise exception 'invalid roster payload' using errcode = '22023';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_members) as member
    where coalesce(member ->> 'studentId', '') !~ '^20[0-9]{6}$'
  ) then
    raise exception '학번은 20으로 시작하는 8자리여야 합니다.' using errcode = '22023';
  end if;

  select secret into strict hmac_key from private.club_member_hmac_key;

  delete from public.club_members where semester = p_semester;

  -- A 학번 listed twice in one file counts once.
  insert into public.club_members (semester, name, department, entry_year, student_key)
  select
    p_semester,
    btrim(member ->> 'name'),
    btrim(member ->> 'department'),
    substr(member ->> 'studentId', 3, 2),
    encode(extensions.hmac(convert_to(member ->> 'studentId', 'UTF8'), hmac_key, 'sha256'), 'hex')
  from jsonb_array_elements(p_members) as member
  on conflict (semester, student_key) do nothing;

  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;

revoke all on function public.replace_club_members(text, jsonb) from public, anon;
grant execute on function public.replace_club_members(text, jsonb) to authenticated;

-- Cumulative roster across semesters: one person per 학번 (latest semester's 이름/학과 kept).
-- jsonb return avoids the PostgREST max-rows cap on set-returning RPCs.
create or replace function public.list_unique_club_members()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return coalesce(
    (
      select jsonb_agg(jsonb_build_object('name', name, 'department', department, 'entryYear', entry_year) order by entry_year, name)
      from (
        select distinct on (student_key) entry_year, name, department
        from public.club_members
        order by student_key, semester desc
      ) as unique_members
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.list_unique_club_members() from public, anon;
grant execute on function public.list_unique_club_members() to authenticated;

commit;
