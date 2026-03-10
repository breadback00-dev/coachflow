-- Sprint 1: Consultants + Clients tables
-- Run via: npx supabase db push

-- ── Consultants ───────────────────────────────────────────────────────────────
-- Extends Supabase auth.users. One row per registered consultant.

create table if not exists consultants (
  id                     uuid references auth.users primary key,
  firm_name              text,
  role_title             text,
  approach               text,
  default_tone           text default 'warm and direct',
  email_signature        text,
  google_calendar_token  jsonb,
  created_at             timestamp with time zone default now()
);

alter table consultants enable row level security;

create policy "Consultants: own row"
  on consultants for all
  using (id = auth.uid());

-- Auto-create a consultant row when a new user signs up.
-- This keeps the consultants table in sync without needing a separate API call.
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.consultants (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();


-- ── Clients ───────────────────────────────────────────────────────────────────
-- Unified table for both programme types.
-- Path-specific fields live in programme_config JSONB.

create table if not exists clients (
  id                  uuid primary key default gen_random_uuid(),
  consultant_id       uuid references consultants(id) not null,
  programme_type      text not null check (programme_type in ('executive_coaching', 'organisational_programme')),
  name                text not null,
  email               text not null,
  timezone            text not null default 'Europe/London',
  start_date          date not null,
  goals               text not null,
  additional_context  text,
  programme_config    jsonb not null default '{}',
  status              text default 'onboarding' check (status in ('onboarding', 'ready', 'active', 'completed', 'paused')),
  created_at          timestamp with time zone default now()
);

alter table clients enable row level security;

create policy "Clients: own records"
  on clients for all
  using (consultant_id = auth.uid());

-- Indexes for dashboard filtering
create index if not exists idx_clients_consultant     on clients(consultant_id);
create index if not exists idx_clients_programme_type on clients(consultant_id, programme_type);
create index if not exists idx_clients_status         on clients(consultant_id, status);
