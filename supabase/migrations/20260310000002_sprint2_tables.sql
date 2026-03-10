-- Sprint 2: Remaining output tables
-- Run via Supabase Dashboard → SQL Editor

-- ── Welcome Emails ────────────────────────────────────────────────────────────

create table if not exists welcome_emails (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid references clients(id) on delete cascade not null,
  subject             text not null,
  body                text not null,
  sent                boolean default false,
  sent_at             timestamp with time zone,
  edited              boolean default false,
  generation_version  text default 'v1',
  created_at          timestamp with time zone default now()
);

alter table welcome_emails enable row level security;
create policy "Own welcome_emails"
  on welcome_emails for all
  using (client_id in (select id from clients where consultant_id = auth.uid()));

-- ── Email Version History ─────────────────────────────────────────────────────

create table if not exists email_versions (
  id                uuid primary key default gen_random_uuid(),
  welcome_email_id  uuid references welcome_emails(id) on delete cascade not null,
  subject           text not null,
  body              text not null,
  version_number    integer not null,
  created_at        timestamp with time zone default now()
);

alter table email_versions enable row level security;
create policy "Own email_versions"
  on email_versions for all
  using (
    welcome_email_id in (
      select we.id from welcome_emails we
      join clients c on c.id = we.client_id
      where c.consultant_id = auth.uid()
    )
  );

-- ── Questionnaires ────────────────────────────────────────────────────────────

create table if not exists questionnaires (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid references clients(id) on delete cascade not null,
  questions           jsonb not null,
  share_link          text unique,
  responses           jsonb,
  completed           boolean default false,
  completed_at        timestamp with time zone,
  ai_insights         jsonb,
  generation_version  text default 'v1',
  created_at          timestamp with time zone default now()
);

alter table questionnaires enable row level security;
create policy "Own questionnaires"
  on questionnaires for all
  using (client_id in (select id from clients where consultant_id = auth.uid()));

-- ── Roadmaps ──────────────────────────────────────────────────────────────────

create table if not exists roadmaps (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid references clients(id) on delete cascade not null,
  milestones          jsonb not null,
  generation_version  text default 'v1',
  created_at          timestamp with time zone default now()
);

alter table roadmaps enable row level security;
create policy "Own roadmaps"
  on roadmaps for all
  using (client_id in (select id from clients where consultant_id = auth.uid()));

-- ── Schedules ─────────────────────────────────────────────────────────────────

create table if not exists schedules (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid references clients(id) on delete cascade not null,
  sessions            jsonb not null,
  generation_version  text default 'v1',
  created_at          timestamp with time zone default now()
);

alter table schedules enable row level security;
create policy "Own schedules"
  on schedules for all
  using (client_id in (select id from clients where consultant_id = auth.uid()));
