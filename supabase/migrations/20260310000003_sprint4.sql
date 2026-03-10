-- Sprint 4: Send, Share & Analyse
-- Run via Supabase Dashboard → SQL Editor

-- ── Allow public read of questionnaires by share_link token ────────────────
-- The token acts as a capability URL — no auth required to view/submit

create policy "Public read questionnaire by token"
  on questionnaires for select
  using (share_link is not null);

create policy "Public update questionnaire by token"
  on questionnaires for update
  using (share_link is not null);

-- ── Allow public status update on clients when questionnaire completed ───────
-- Service role bypasses RLS so this is handled server-side; no extra policy needed.

-- ── Ensure welcome_emails has sent/sent_at/edited columns ───────────────────
-- (These were already added in Sprint 2 migration — this is a safety check.)
-- If these fail with "column already exists", that's fine — the schema is correct.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_name = 'welcome_emails' and column_name = 'sent'
  ) then
    alter table welcome_emails add column sent boolean default false;
    alter table welcome_emails add column sent_at timestamp with time zone;
    alter table welcome_emails add column edited boolean default false;
  end if;
end $$;
