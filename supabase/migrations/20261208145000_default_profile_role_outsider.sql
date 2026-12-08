-- Expand step: lets profile inserts omit role before the self-insert policy is tightened.
alter table public.users alter column role set default 'OUTSIDER';
