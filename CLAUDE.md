# CoachFlow

AI client onboarding + intelligence for coaching and consultancy firms. Generates a complete onboarding experience in 30 seconds, then produces AI client intelligence reports from intake responses.

Target: Consultancies that blend executive coaching, training, and organisational strategy.

## Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Database + Auth:** Supabase (Postgres, Row Level Security, Auth)
- **AI:** Claude API (Anthropic) — structured JSON responses
- **Email:** Resend API
- **Calendar:** Google Calendar API (OAuth 2.0)
- **Styling:** Tailwind CSS
- **Deployment:** Vercel

## Two Programme Paths

The system supports two onboarding workflows via a `programme_type` selector:

**Path A: Executive Coaching (1-to-1)** — built first
- Client is an individual (CEO, VP, senior manager)
- Generates: welcome email, intake questionnaire, coaching roadmap, session schedule
- Intelligence report: goals, motivations, obstacles, risks, coaching approach

**Path B: Organisational Programme** — built second (Sprint 6)
- Client is an organisation (represented by key stakeholder)
- Generates: kickoff email, stakeholder discovery questionnaire, delivery plan, workshop schedule
- Intelligence report: strategic priorities, culture, change readiness, stakeholder map, risks

Paths share: database, auth, dashboard, email, questionnaire sharing, calendar sync.
Paths diverge: form fields, AI prompts, intelligence report structure.

## Architecture

```
app/
├── (auth)/login, signup
├── (protected)/dashboard/
│   ├── page.tsx              # Client list + filters
│   ├── new/page.tsx          # New client (programme type selector)
│   ├── [clientId]/page.tsx   # Client view (tabbed)
│   └── settings/page.tsx     # Firm profile, templates, calendar
├── q/[token]/                # Public questionnaire (no auth)
├── api/
│   ├── clients/              # CRUD
│   ├── generate/             # Onboarding package (both paths)
│   ├── regenerate/           # Single output
│   ├── send-email/           # Resend
│   ├── questionnaire/        # Public form handler
│   ├── intelligence/         # AI Client Intelligence Report
│   ├── calendar/             # Google OAuth + sync
│   ├── notes/                # Session notes CRUD
│   ├── briefs/               # AI session briefs
│   └── cron/                 # Briefs + status automation
lib/
├── supabase.ts, claude.ts, scheduling.ts, auth-context.tsx, types.ts
```

## Database

10 tables. See full schema in `CoachFlow_Product_Spec_v3.md` or `/supabase/migrations/`.

Key tables: consultants, clients, welcome_emails, email_versions, questionnaires, roadmaps, schedules, templates, session_notes, session_briefs.

**Critical: `clients.programme_config`** is a JSONB column storing all path-specific fields. Path A and Path B share one clients table.

**RLS pattern:** Direct tables: `consultant_id = auth.uid()`. Child tables: join through clients.

**Status flow:** onboarding → ready → active → completed | paused (automated in Phase 2).

## Key Design Decisions

1. **Onboarding + intelligence is the core product.** Not a CRM. The onboarding package gets them in the door; the intelligence report makes them stay.

2. **Two paths, one architecture.** Programme type selector branches form fields, AI prompts, and intelligence report structure. Everything else is shared.

3. **Hybrid scheduling.** Code generates dates. AI assigns type/focus. Never let AI do date arithmetic.

4. **Domain-specific prompts.** Always include: consultant's approach, client seniority, focus areas, programme context.

5. **Generation versioning.** Every AI output has `generation_version`. Increment when changing prompts.

6. **programme_config JSONB.** Path-specific form data as structured JSON, not separate columns.

7. **Intelligence report is the differentiator.** Content generation is replicable. Insight generation is not.

## Coding Conventions

- Server Components by default. Client Components only for state/interactivity.
- `"use client"` directive at top of client components.
- API routes in `app/api/` using Route Handlers.
- Supabase: server-side `createServerComponentClient`, client-side `createClientComponentClient`.
- All API responses: `{ data, error }` shape.
- Programme type branching in API routes and prompt selection.
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

## Commands

```bash
npm run dev          # Dev server
npm run build        # Production build
npm run lint         # ESLint
npx supabase start   # Local Supabase
npx supabase db push # Push migrations
```

## Claude API Usage

- Model: `claude-sonnet-4-20250514` (or latest)
- Always request JSON with explicit schema in system prompt
- Parse with try/catch, strip markdown fences before JSON.parse
- Pre-calculated session dates passed in prompt (hybrid approach)
- Different system prompts per programme type — stored in `/lib/prompts/`
- Intelligence prompts: look beyond surface, identify contradictions, note what is NOT said

## Current Build Status

<!-- UPDATE AFTER EVERY SPRINT -->
- [x] Phase 0: Spec complete (v3.0)
- [ ] Phase 1: Core onboarding — executive coaching path (Sprint 1–3)
- [ ] Phase 2: Send, share, intelligence (Sprint 4)
- [ ] Phase 3: Calendar + notes + briefs (Sprint 5)
- [ ] Phase 4: Organisational programme path (Sprint 6)
- [ ] Phase 5: Polish + growth (Sprint 7)

**Currently working on:** Sprint 1 — Project setup + auth

## Gotchas

- RLS must be enabled on EVERY table.
- `generation_version` must be set on every AI output save.
- `programme_config` JSONB validated before save — different shape per programme type.
- Google Calendar OAuth tokens expire — store refresh tokens, handle refresh.
- Resend free tier: 100 emails/day.
- Public questionnaire `/q/[token]` must NOT require auth.
- When regenerating, don't regenerate session dates — only re-run AI content.
- Org programme sessions have variable durations — `duration_minutes` per session in JSONB.
- Path B prompts written and tested separately from Path A.
