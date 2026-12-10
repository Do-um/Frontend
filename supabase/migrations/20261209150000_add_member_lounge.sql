-- Member lounge: 담벼락(wall posts) and 활동신청(Google Form link list). DOUM members and admins only.
begin;

-- 담벼락 ---------------------------------------------------------------
create table if not exists public.lounge_wall_posts (
  id bigserial primary key,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  is_anonymous boolean not null default false,
  author_public_user_id bigint not null default public.current_public_user_id() references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_lounge_wall_posts_created_at on public.lounge_wall_posts(created_at desc);

alter table public.lounge_wall_posts enable row level security;

-- No direct select: anonymous authors must not leak through the table. Reads go through list_lounge_wall_posts().
revoke all on table public.lounge_wall_posts from anon, authenticated;
grant insert on table public.lounge_wall_posts to authenticated;
grant usage on sequence public.lounge_wall_posts_id_seq to authenticated;

drop policy if exists "lounge wall member insert" on public.lounge_wall_posts;
create policy "lounge wall member insert"
on public.lounge_wall_posts
for insert
to authenticated
with check (
  public.is_doum_member()
  and author_public_user_id = public.current_public_user_id()
);

-- DELETE ... WHERE needs SELECT on the table, so deletion is an RPC that checks author/admin itself.
create or replace function public.delete_lounge_wall_post(p_post_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.lounge_wall_posts
  where id = p_post_id
    and (
      public.is_admin()
      or (public.is_doum_member() and author_public_user_id = public.current_public_user_id())
    );

  if not found then
    raise exception '삭제할 수 없는 글입니다.' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.delete_lounge_wall_post(bigint) from public, anon;
grant execute on function public.delete_lounge_wall_post(bigint) to authenticated;

create or replace function public.list_lounge_wall_posts()
returns table (
  id bigint,
  content text,
  author_name text,
  is_anonymous boolean,
  is_mine boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    post.id,
    post.content,
    case when post.is_anonymous then null else author.name::text end,
    post.is_anonymous,
    post.author_public_user_id = public.current_public_user_id(),
    post.created_at
  from public.lounge_wall_posts post
  join public.users author on author.id = post.author_public_user_id
  where public.is_doum_member()
  order by post.created_at desc
  limit 200
$$;

revoke all on function public.list_lounge_wall_posts() from public, anon;
grant execute on function public.list_lounge_wall_posts() to authenticated;

-- 활동신청 -------------------------------------------------------------
create table if not exists public.activity_applications (
  id bigserial primary key,
  category varchar(20) not null check (category in ('MT', 'CONTINUE', 'GATHERING', 'STAFF', 'VOLUNTEER', 'ETC')),
  title varchar(200) not null check (char_length(btrim(title)) > 0),
  description text not null default '',
  form_url varchar(500) not null check (form_url like 'https://%'),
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

commit;
