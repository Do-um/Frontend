-- Daily 03:00 KST (18:00 UTC) purge of activity applications/responses older than 6 months.
-- Requires the pg_cron extension (Supabase: Database → Extensions → pg_cron). Not loadable in the local test cluster.
create extension if not exists pg_cron;

select cron.schedule(
  'purge-old-activity-applications',
  '0 18 * * *',
  $$select public.purge_old_activity_applications()$$
);

-- Rollback: select cron.unschedule('purge-old-activity-applications');
