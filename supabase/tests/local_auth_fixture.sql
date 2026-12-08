-- Minimal stand-in for the database roles and request claims supplied by Supabase.
-- This file is only loaded into the temporary PostgreSQL test cluster.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;

create schema auth;
create table auth.users (id uuid primary key, email text);

create function auth.jwt()
returns jsonb
language sql stable
as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb
$$;

create function auth.uid()
returns uuid
language sql stable
as $$
  select (auth.jwt() ->> 'sub')::uuid
$$;

grant usage on schema auth to anon, authenticated, service_role;

-- Minimal stand-in for Supabase Storage tables targeted by storage policy migrations.
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean);
create table storage.objects (id uuid primary key, bucket_id text references storage.buckets(id), name text, owner uuid);
