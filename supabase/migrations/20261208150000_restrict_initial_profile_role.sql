begin;

alter table public.users alter column role set default 'OUTSIDER';

-- New profiles start as outsiders. The existing admin update policy handles promotion.
drop policy if exists "users self insert" on public.users;
create policy "users self insert"
on public.users
for insert
to authenticated
with check (
  public.current_auth_user_id() is not null
  and auth_user_id = public.current_auth_user_id()
  and lower(email) = public.current_user_email()
  and public.is_allowed_login_email()
  and role = 'OUTSIDER'
);

commit;
