-- Retention for activity applications/responses: 6 months → 1 year. The daily pg_cron job keeps calling this function.
-- Rollback: rerun the function body from 20261210100000 with interval '6 months'.
create or replace function public.purge_old_activity_applications()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.activity_application_responses where created_at < now() - interval '1 year';
  delete from public.activity_applications where created_at < now() - interval '1 year';
$$;

revoke all on function public.purge_old_activity_applications() from public, anon, authenticated;
