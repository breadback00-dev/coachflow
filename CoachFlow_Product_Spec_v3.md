# CoachFlow — AI Client Onboarding for Coaching & Consultancy Firms

## Product Specification v3.0

**Product positioning:** Generate a complete client onboarding experience in 30 seconds.
**Target customer:** Consultancies that blend executive coaching, training, and organisational strategy (like 91 Untold, The Oxford Group, Lane4, Notion Consulting)
**Tech stack:** Next.js + Supabase + Claude API + Resend (email) + Google Calendar API
**Goal:** A real, sellable SaaS product — onboarding + client intelligence as the core, not a CRM

---

## The Problem

Consultancies that do executive coaching and organisational change programmes onboard new clients constantly — and it's a mess every time.

For a new executive coaching client: someone copies a previous welcome email, rewrites it, creates an intake questionnaire from scratch (or reuses one that doesn't quite fit), manually builds a coaching timeline, and emails calendar invites one by one. It takes 30–60 minutes per client, it's inconsistent, and it looks unprofessional when things get missed.

For a new organisational programme: someone pulls together a stakeholder discovery form, writes a programme brief, outlines a delivery timeline, and prepares a team communication plan. This takes even longer because each engagement is bespoke, and the consultant is starting from a blank page every time.

The real pain isn't just the admin time. It's that these consultancies never build intelligence from the process. Every intake questionnaire gets filled in, read once, and forgotten. The patterns, risks, and insights buried in client responses are never surfaced — they live in the consultant's head or get lost entirely.

**CoachFlow fixes both problems:**
1. It generates a complete, tailored onboarding package in seconds — for both executive coaching clients and organisational programmes.
2. After the client completes their intake, it produces an AI Client Intelligence Report — surfacing patterns, risks, motivations, and recommended approaches that the consultant would normally take hours to identify.

**The product story:**
"Generate a complete coaching or consultancy onboarding experience in 30 seconds — then let AI tell you what you need to know about your client before the first session."

---

## Two Programme Paths

CoachFlow supports two fundamentally different onboarding workflows under one system. The consultant selects the programme type when adding a new client, and the form fields, AI prompts, questionnaire design, and intelligence report all adapt accordingly.

### Path A: Executive Coaching (1-to-1)

**Who the client is:** An individual — a CEO, VP, senior manager, or high-potential leader.
**Who commissions it:** Sometimes the individual themselves, sometimes their organisation's HR or L&D team.
**What gets generated:**
- Personalised welcome email to the coachee
- Intake questionnaire (individual focus: leadership style, goals, challenges, communication preferences, career context)
- Coaching roadmap (phased plan with milestones)
- Session schedule (deterministic dates + AI-assigned focus per session)

**AI Intelligence Report focuses on:**
- Primary goals and hidden motivations
- Core obstacles and risk factors
- Personality and communication traits
- Recommended coaching approach and techniques

**Build priority: This path is built first.**

### Path B: Organisational Programme (team/company)

**Who the client is:** An organisation — represented by a key stakeholder (often HR Director, L&D Lead, or CEO).
**What gets generated:**
- Welcome/kickoff email to the key stakeholder
- Stakeholder discovery questionnaire (organisational focus: strategic objectives, culture, team dynamics, blockers, success metrics, politics)
- Programme delivery plan (phased timeline with workstreams)
- Session/workshop schedule (for programmes that include multiple sessions or training days)

**AI Intelligence Report focuses on:**
- Strategic priorities and tensions
- Cultural dynamics and change readiness
- Key stakeholder map and influence patterns
- Risk areas and potential resistance
- Recommended programme approach

**Build priority: This path is built second, after Path A is working.**

### How the paths share architecture

The underlying database, auth, dashboard, email sending, questionnaire sharing, and calendar sync are all shared. The divergence happens at three points:
1. **Onboarding form fields** — different fields per programme type
2. **AI prompts** — domain-specific prompt templates per programme type
3. **Intelligence report structure** — different analysis schema per programme type

This means building Path A gives you ~80% of the infrastructure. Path B is primarily new prompts, form fields, and report structures layered on top.

---

## Build Phases

### Phase 1: Core Onboarding (Executive Coaching Path)
*Goal: The core product loop works end-to-end for executive coaching clients*

- User registration and login (Supabase Auth)
- Consultant profile setup (firm name, coaching approach, tone)
- "Add New Client" form with programme type selector (only Executive Coaching active in Phase 1)
- AI generates onboarding package (welcome email, questionnaire, roadmap, schedule)
- Deterministic scheduling (code generates dates, AI generates content)
- Generation version tracking on all AI outputs
- Regenerate button for any individual output
- Dashboard showing all clients with status and filtering
- Individual client view with all outputs displayed

### Phase 2: Send, Share & Analyse
*Goal: The tool actually communicates with clients and generates intelligence*

- Welcome email sent via Resend API (with edit and version history)
- Intake questionnaire generates a shareable link (client fills it out, no login required)
- "Powered by CoachFlow" branding on public questionnaire
- **AI Client Intelligence Report** — auto-generated when questionnaire is completed
- Automated status updates (sent → completed → ready)
- PDF export for roadmap and schedule

### Phase 3: Session Preparation
*Goal: CoachFlow becomes essential to the ongoing workflow, not just onboarding*

- Google Calendar integration (OAuth, create events, send invites)
- Session notes system (per-session notes, action items, reflections)
- **AI Session Brief** — generated before each session with context, recent notes, and suggested focus
- Cron jobs for auto-generating briefs and updating statuses

### Phase 4: Organisational Programme Path
*Goal: The second programme type is live*

- Organisational programme form fields and validation
- Organisation-specific AI prompts (questionnaire, roadmap, schedule)
- Organisation-specific intelligence report structure
- Workshop/training day scheduling (different cadence from coaching sessions)
- Programme type filtering on dashboard

### Phase 5: Polish & Growth
*Goal: Production-ready, sellable, scalable*

- Customisable templates (tone, default sections, firm branding)
- Settings page (firm profile, team members, calendar connection)
- Dashboard analytics (active clients, pipeline, upcoming sessions)
- UI polish, responsive design, empty states, error handling

---

## Core Features

### 1. Authentication & Firm Setup

**What it does:**
- Consultant signs up with email + password
- Consultant sets up their firm profile (firm name, coaching approach, default tone)
- Each consultant sees only their own clients
- Session persistence, password reset

**Technical approach:**
- Supabase Auth (email/password, Google OAuth added in Phase 3)
- Row Level Security on all tables
- Auth context wrapping the app

**Database table: `consultants`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Links to Supabase auth.users.id |
| firm_name | text | e.g. "91 Untold" |
| role_title | text | e.g. "Executive Coach", "Managing Consultant" |
| approach | text | e.g. "NLP, positive psychology, systems thinking" |
| default_tone | text | e.g. "warm and direct", "formal and structured" |
| email_signature | text | Sign-off for emails |
| google_calendar_token | jsonb | OAuth tokens (Phase 3) |
| created_at | timestamp | Auto |

---

### 2. Client Onboarding Form

The form adapts based on the selected programme type. Shared fields appear for both paths; path-specific fields appear conditionally.

**Shared fields (both paths):**

| Field | Type | Required | Example |
|-------|------|----------|---------|
| Programme type | select | Yes | Executive Coaching / Organisational Programme |
| Client name | text | Yes | "James Parker" or "Chubb Insurance" |
| Client email | text | Yes | Primary contact email |
| Client timezone | select | Yes | "Europe/London" |
| Start date | date | Yes | 2026-04-01 |
| Goals/objectives | textarea | Yes | What the engagement should achieve |
| Additional context | textarea | No | Background, politics, relevant history |

**Executive Coaching fields (Path A):**

| Field | Type | Required | Example |
|-------|------|----------|---------|
| Coachee job title | text | Yes | "VP of Operations" |
| Coachee seniority | select | Yes | C-suite / Senior leadership / Mid-management / High-potential |
| Commissioning party | select | Yes | Self-funded / Organisation-sponsored |
| Sponsor name | text | No | "HR Director — Sarah Wells" (if org-sponsored) |
| Coaching focus area | multi-select | Yes | Leadership presence, delegation, communication, resilience, career transition, team dynamics, decision-making, stakeholder management |
| Programme duration | select | Yes | 6 sessions / 8 sessions / 12 sessions / Custom |
| Session frequency | select | Yes | Weekly / Fortnightly / Monthly |
| Session length | select | Yes | 60 min / 90 min / 120 min |
| Preferred session day | select | No | Monday–Friday |
| Preferred session time | select | No | Morning / Afternoon / Evening |

**Organisational Programme fields (Path B):**

| Field | Type | Required | Example |
|-------|------|----------|---------|
| Organisation name | text | Yes | "Chubb Insurance" |
| Organisation size | select | Yes | <50 / 50-200 / 200-1000 / 1000+ |
| Key stakeholder name | text | Yes | "David Chen, HR Director" |
| Key stakeholder role | text | Yes | "HR Director" |
| Programme type | select | Yes | Leadership development / Culture change / Team performance / Strategic away day / Change management / Custom |
| Number of participants | text | Yes | "Senior leadership team (12 people)" |
| Programme duration | select | Yes | Single day / 2-3 days / 4-8 weeks / 3-6 months / 6-12 months |
| Delivery format | multi-select | Yes | In-person workshops / Virtual sessions / 1-to-1 coaching / Group coaching / Blended |
| Budget range | select | No | <£5k / £5-15k / £15-50k / £50k+ / Not yet defined |
| Industry sector | text | No | "Financial services" |

**Database table: `clients`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| consultant_id | uuid | FK to consultants.id |
| programme_type | text | "executive_coaching" or "organisational_programme" |
| name | text | Person name (Path A) or organisation name (Path B) |
| email | text | Primary contact |
| timezone | text | IANA timezone string |
| start_date | date | |
| goals | text | |
| additional_context | text | Nullable |
| programme_config | jsonb | All path-specific fields stored as structured JSON |
| status | text | "onboarding" / "ready" / "active" / "completed" / "paused" |
| created_at | timestamp | Auto |

**Design decision:** Path-specific fields are stored in a single `programme_config` JSONB column rather than separate columns. This keeps the schema clean and makes adding new programme types in the future trivial — you just define a new config shape, not new database columns.

---

### 3. AI-Generated Onboarding Package

When the consultant submits the form, the system generates the full onboarding package. Session dates are generated deterministically by code. AI handles all content.

**Why hybrid generation:**
AI is excellent at writing personalised emails and understanding coaching context. It is unreliable at date arithmetic. Your code calculates every session/workshop date. Claude assigns meaning to each date.

**Generation version tracking:**
Every AI output includes a `generation_version` field tracking the prompt version used. This enables prompt iteration, debugging, and regression testing.

**Regenerate functionality:**
Each output has a "Regenerate" button that re-runs AI generation for just that output using current client data. Old version is overwritten (email history handled separately).

#### Output 1: Welcome Email

**Executive Coaching version:**
Personalised to the coachee. Warm, professional tone. Covers: greeting, what to expect from the coaching programme, how to prepare for the first session, next steps (questionnaire link). If organisation-sponsored, acknowledges the sponsor relationship appropriately.

**Organisational Programme version:**
Addressed to the key stakeholder. More formal/strategic tone. Covers: programme overview, what to expect during discovery phase, stakeholder involvement needed, next steps (discovery questionnaire), timeline overview.

**Database table: `welcome_emails`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| client_id | uuid | FK to clients.id |
| subject | text | |
| body | text | HTML body |
| sent | boolean | Default false |
| sent_at | timestamp | Nullable |
| edited | boolean | Default false |
| generation_version | text | |
| created_at | timestamp | |

**Database table: `email_versions`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| welcome_email_id | uuid | FK to welcome_emails.id |
| subject | text | |
| body | text | |
| version_number | integer | Auto-incrementing per email |
| created_at | timestamp | |

---

#### Output 2: Intake Questionnaire

**Executive Coaching version (8–15 questions):**
Tailored to the coachee's seniority, focus areas, and goals. Categories: leadership self-assessment, current challenges, desired outcomes, working style and preferences, relationships and stakeholders, previous development experience, success metrics.

**Organisational Programme version (10–20 questions):**
Tailored to the programme type and organisational context. Categories: strategic context and drivers, current culture and team dynamics, previous change initiatives (what worked, what didn't), stakeholder landscape, success metrics and KPIs, constraints and risks, participant readiness, desired outcomes at individual and organisational level.

**Database table: `questionnaires`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| client_id | uuid | FK to clients.id |
| questions | jsonb | Array of { question, type, options?, category } |
| share_link | text | Unique URL |
| responses | jsonb | Client's answers |
| completed | boolean | Default false |
| completed_at | timestamp | |
| ai_insights | jsonb | Intelligence report (Phase 2) |
| generation_version | text | |
| created_at | timestamp | |

---

#### Output 3: Programme Roadmap

**Executive Coaching version:**
Phase-by-phase coaching plan with milestones. Example: Discovery → Foundation → Development → Practice → Integration → Close. Each phase has a focus area, activities, and a milestone marker.

**Organisational Programme version:**
Workstream-based delivery plan. Example: Discovery & Scoping → Design → Delivery Wave 1 → Review & Adjust → Delivery Wave 2 → Embedding → Evaluation. Includes stakeholder touchpoints and governance checkpoints.

**Database table: `roadmaps`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| client_id | uuid | FK to clients.id |
| milestones | jsonb | Array of { week, phase, focus, milestone, date, completed } |
| generation_version | text | |
| created_at | timestamp | |

---

#### Output 4: Session/Workshop Schedule (Hybrid Generation)

**Step 1 — Code generates dates:**
Uses start date, frequency, duration, preferred day, and client timezone. Pure date arithmetic.

**Step 2 — AI assigns content:**
Claude receives the pre-calculated dates and assigns type and focus to each.

**Executive Coaching version:**
Sessions: discovery, regular, mid-point review, final review. Focus assigned based on coaching roadmap phases and coachee goals.

**Organisational Programme version:**
Sessions/workshops: discovery workshop, design session, delivery days, review checkpoint, embedding session, evaluation. May include different session types (full day workshop, 90-min virtual session, 1-to-1 coaching within programme).

**Database table: `schedules`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| client_id | uuid | FK to clients.id |
| sessions | jsonb | Array of { number, date, time, timezone, type, format, focus, duration_minutes, calendar_event_id? } |
| generation_version | text | |
| created_at | timestamp | |

**Note:** Organisational programme sessions include `format` (workshop / virtual / coaching / away day) and `duration_minutes` which can vary per session, unlike executive coaching where every session is the same length.

---

### 4. AI Client Intelligence Report (Phase 2) — The Core Differentiator

This is the feature that makes CoachFlow feel magical rather than just helpful. When a client completes their intake questionnaire, the system produces an intelligence report that surfaces what would normally take the consultant hours of reading and reflection to identify.

**Why this is the highest-value feature:**
The onboarding package is content generation — useful but replicable. The intelligence report is insight generation — it analyses patterns, identifies risks, and recommends approaches. This is something the consultant cannot easily do themselves at this depth and speed. It makes them better at their job, not just faster at admin.

**Executive Coaching Intelligence Report:**

| Section | What it surfaces |
|---------|-----------------|
| Primary Goals | What the coachee explicitly wants to achieve |
| Hidden Motivations | What's driving the goals beneath the surface (read between the lines of responses) |
| Core Obstacles | Internal and external blockers likely to impede progress |
| Risk Factors | Things that could derail the coaching (e.g. unrealistic expectations, low commitment, organisational politics) |
| Communication & Working Style | How the coachee prefers to be challenged, supported, and communicated with |
| Recommended Coaching Approach | Specific techniques, frameworks, and focus areas suggested for this coachee |
| Key Questions for First Session | 3-5 specific questions to explore in the opening session |

**Organisational Programme Intelligence Report:**

| Section | What it surfaces |
|---------|-----------------|
| Strategic Priorities | What the organisation actually needs (which may differ from what they asked for) |
| Cultural Dynamics | Patterns in how the organisation operates, communicates, and responds to change |
| Change Readiness | How prepared the organisation is for the proposed programme |
| Stakeholder Map | Key influencers, champions, potential resistors, and their likely positions |
| Risk Areas | Political dynamics, resource constraints, competing priorities, fatigue from previous initiatives |
| Hidden Tensions | Contradictions or gaps in the questionnaire responses that suggest unspoken issues |
| Recommended Programme Approach | Delivery methods, sequencing, and techniques tailored to this organisation |
| Key Questions for Discovery Session | 3-5 questions to explore with the stakeholder |

**Prompt strategy (Executive Coaching example):**
```
You are a senior coaching psychologist analysing intake questionnaire
responses for an executive coaching engagement.

Consultant profile:
- Firm: {firm_name}
- Approach: {approach} (e.g. NLP, positive psychology, systems thinking)

Coachee profile:
- Name: {name}
- Role: {job_title} ({seniority})
- Coaching focus: {focus_areas}
- Goals: {goals}
- Context: {additional_context}

Questionnaire responses:
{formatted_responses}

Analyse these responses with depth. Look beyond surface answers.
Identify patterns, contradictions, and what is NOT being said.

Respond with JSON:
{
  "primary_goals": [{ "goal": "...", "evidence": "..." }],
  "hidden_motivations": [{ "motivation": "...", "signal": "..." }],
  "core_obstacles": [{ "obstacle": "...", "severity": "high/medium/low" }],
  "risk_factors": [{ "risk": "...", "severity": "high/medium/low", "mitigation": "..." }],
  "communication_style": { "preferences": "...", "approach_notes": "..." },
  "recommended_approach": {
    "techniques": ["..."],
    "focus_sequence": ["..."],
    "rationale": "..."
  },
  "first_session_questions": ["...", "...", "..."],
  "summary": "2-3 sentence overall assessment"
}
```

**Trigger:** Runs automatically when questionnaire responses are saved. Can also be manually re-triggered with a "Re-analyse" button.

**Display:** Dedicated "Intelligence" tab on the client view. Clean card layout. Risks colour-coded by severity. The summary appears as a banner at the top of the client view so the consultant sees it immediately.

---

### 5. Dashboard

**Client list view:**
- Cards or rows showing each client
- Programme type badge (Executive Coaching / Organisational Programme)
- Status badge (onboarding / ready / active / completed / paused)
- Client name, start date
- Filter by: programme type, status
- Search by client name

**Individual client view (tabbed):**
- **Overview** — client summary, intelligence report summary banner, status
- **Onboarding** — all four outputs with View, Edit, Copy, Regenerate, Send/Share buttons
- **Intelligence** — full AI Client Intelligence Report (Phase 2)
- **Sessions** — schedule with calendar sync, session notes (Phase 3)

**Stats (Phase 5):**
- Active clients by programme type
- Clients onboarded this month
- Pending questionnaires
- Upcoming sessions this week

---

### 6. Email Sending with Version History (Phase 2)

- Resend API (free tier: 100 emails/day)
- Consultant reviews AI-generated draft, edits if needed
- Every edit saved as a new version (revertable)
- "Send" delivers via Resend, updates status and timestamp
- Email includes questionnaire share link

---

### 7. Shareable Questionnaire with Branding (Phase 2)

- Unique URL per questionnaire (e.g. `/q/abc123`)
- No login required for client
- Page shows the consultant's firm name at top, "Powered by CoachFlow" in footer
- Responses saved to database
- Triggers AI Intelligence Report generation automatically
- Status auto-updates to "ready"
- Consultant notified when completed

---

### 8. Automated Status Updates (Phase 2)

```
Client created                    → "onboarding"
Welcome email sent                → "onboarding" (no change)
Questionnaire completed           → "ready"
First session date passed         → "active"
Final session date passed         → "completed"
Consultant manually pauses        → "paused"
```

---

### 9. Google Calendar Integration (Phase 3)

- Consultant connects Google Calendar via OAuth in Settings
- "Sync to Calendar" button on any client's schedule
- Creates events with: session title, date/time in client timezone, description with session focus, client added as attendee
- Stores `calendar_event_id` per session to prevent duplicates
- Updates events if schedule is regenerated

---

### 10. Session Notes (Phase 3)

**Per-session capture:**
- Session notes (freeform)
- Action items (with completion tracking)
- Consultant reflections (private)
- Session rating (1-5)

**Database table: `session_notes`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| client_id | uuid | FK to clients.id |
| session_number | integer | |
| session_date | date | |
| notes | text | |
| action_items | jsonb | Array of { item, completed, due_date? } |
| consultant_reflections | text | Private |
| session_rating | integer | 1-5 |
| created_at | timestamp | |
| updated_at | timestamp | |

---

### 11. AI Session Brief (Phase 3)

Generated 24 hours before each session (cron) or manually.

**Contents:**
- Client snapshot (name, programme, progress)
- Recent context (last 1-2 sessions summary)
- Outstanding action items
- Intelligence report highlights (from initial analysis)
- Suggested focus for upcoming session
- Questions to ask

**Database table: `session_briefs`**
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| client_id | uuid | FK to clients.id |
| session_number | integer | |
| brief | jsonb | Structured brief content |
| generation_version | text | |
| generated_at | timestamp | |

---

## Tech Architecture

```
┌────────────────────────────────────────────────────────┐
│                       Frontend                          │
│                  Next.js (App Router)                    │
│                                                        │
│  ┌──────────┐ ┌──────────────┐ ┌─────────────────────┐ │
│  │  Auth    │ │  Dashboard   │ │   Client View       │ │
│  │  Pages   │ │  + Filters   │ │ Overview|Onboarding │ │
│  │          │ │  + Stats     │ │ Intelligence|Sessions│ │
│  └──────────┘ └──────────────┘ └─────────────────────┘ │
│  ┌──────────┐ ┌──────────────┐ ┌─────────────────────┐ │
│  │  New     │ │  Settings    │ │  Public             │ │
│  │  Client  │ │  & Templates │ │  Questionnaire      │ │
│  │  (A / B) │ │  & Calendar  │ │  + Firm Branding    │ │
│  └──────────┘ └──────────────┘ └─────────────────────┘ │
└────────────────────────┬───────────────────────────────┘
                         │ API Routes
┌────────────────────────┼───────────────────────────────┐
│  /api/clients            → CRUD (both programme types) │
│  /api/generate           → Onboarding package          │
│  /api/regenerate         → Single output regeneration  │
│  /api/send-email         → Resend API                  │
│  /api/questionnaire      → Public form handler         │
│  /api/intelligence       → AI Client Intelligence      │
│  /api/calendar/connect   → Google OAuth                │
│  /api/calendar/callback  → OAuth redirect              │
│  /api/calendar/sync      → Create/update events        │
│  /api/notes              → Session notes CRUD          │
│  /api/briefs/generate    → AI session brief            │
│  /api/cron/briefs        → Auto-generate briefs        │
│  /api/cron/status        → Auto-update statuses        │
└────────────────────────┬───────────────────────────────┘
                         │
          ┌──────────┬───┼───┬──────────┐
          │          │   │   │          │
     ┌────┴───┐ ┌───┴───┴┐ ┌┴───────┐ ┌┴────────┐
     │Supabase│ │ Claude  │ │ Resend │ │ Google  │
     │   DB   │ │  API    │ │  API   │ │Calendar │
     │ + Auth │ │         │ │        │ │  API    │
     └────────┘ └─────────┘ └────────┘ └─────────┘
```

---

## Database Schema (Full)

```sql
-- Consultants (extends Supabase auth.users)
create table consultants (
  id uuid references auth.users primary key,
  firm_name text,
  role_title text,
  approach text,
  default_tone text default 'warm and direct',
  email_signature text,
  google_calendar_token jsonb,
  created_at timestamp with time zone default now()
);

-- Clients (unified for both programme types)
create table clients (
  id uuid primary key default gen_random_uuid(),
  consultant_id uuid references consultants(id) not null,
  programme_type text not null,  -- 'executive_coaching' or 'organisational_programme'
  name text not null,
  email text not null,
  timezone text not null default 'Europe/London',
  start_date date not null,
  goals text not null,
  additional_context text,
  programme_config jsonb not null,  -- path-specific fields as structured JSON
  status text default 'onboarding',
  created_at timestamp with time zone default now()
);

-- Welcome Emails
create table welcome_emails (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) not null,
  subject text not null,
  body text not null,
  sent boolean default false,
  sent_at timestamp with time zone,
  edited boolean default false,
  generation_version text default 'v1',
  created_at timestamp with time zone default now()
);

-- Email Version History
create table email_versions (
  id uuid primary key default gen_random_uuid(),
  welcome_email_id uuid references welcome_emails(id) not null,
  subject text not null,
  body text not null,
  version_number integer not null,
  created_at timestamp with time zone default now()
);

-- Questionnaires
create table questionnaires (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) not null,
  questions jsonb not null,
  share_link text unique,
  responses jsonb,
  completed boolean default false,
  completed_at timestamp with time zone,
  ai_insights jsonb,
  generation_version text default 'v1',
  created_at timestamp with time zone default now()
);

-- Roadmaps (renamed from timelines — clearer for both paths)
create table roadmaps (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) not null,
  milestones jsonb not null,
  generation_version text default 'v1',
  created_at timestamp with time zone default now()
);

-- Schedules
create table schedules (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) not null,
  sessions jsonb not null,
  generation_version text default 'v1',
  created_at timestamp with time zone default now()
);

-- Templates (Phase 5)
create table templates (
  id uuid primary key default gen_random_uuid(),
  consultant_id uuid references consultants(id) not null,
  programme_type text not null,
  template_type text not null,
  settings jsonb not null,
  created_at timestamp with time zone default now()
);

-- Session Notes (Phase 3)
create table session_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) not null,
  session_number integer not null,
  session_date date not null,
  notes text,
  action_items jsonb default '[]',
  consultant_reflections text,
  session_rating integer check (session_rating between 1 and 5),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Session Briefs (Phase 3)
create table session_briefs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) not null,
  session_number integer not null,
  brief jsonb not null,
  generation_version text default 'v1',
  generated_at timestamp with time zone default now()
);

-- Row Level Security
alter table clients enable row level security;
create policy "Own clients" on clients
  for all using (consultant_id = auth.uid());

alter table welcome_emails enable row level security;
create policy "Own emails" on welcome_emails
  for all using (client_id in (select id from clients where consultant_id = auth.uid()));

-- Same RLS pattern for: email_versions, questionnaires, roadmaps, schedules,
-- session_notes, session_briefs, templates

-- Indexes
create index idx_clients_programme_type on clients(consultant_id, programme_type);
create index idx_clients_status on clients(consultant_id, status);
```

---

## Page Structure

```
/                           → Landing page (public)
/login                      → Login
/signup                     → Registration
/dashboard                  → Client list + stats + filters
/dashboard/new              → New client form (programme type selector)
/dashboard/[clientId]       → Client view (tabbed: Overview | Onboarding | Intelligence | Sessions)
/dashboard/settings         → Firm profile, templates, calendar connection
/q/[token]                  → Public questionnaire (no auth, firm-branded)
```

---

## CLAUDE.md

Create on Day 1 before any application code. Place in project root. Keep under 200 lines. Update at the end of every sprint. The CLAUDE.md file provided alongside this spec covers: project context, tech stack, architecture, database schema references, coding conventions, key design decisions, and current build status.

See the separate `CLAUDE.md` file for the ready-to-use template.

---

## Claude API Prompt Design

### Onboarding Generation (Hybrid Approach)

**Step 1 — Code generates session dates:**
```javascript
function generateSessionDates(startDate, frequency, duration, preferredDay, timezone) {
  // Pure date arithmetic — no AI
  // For org programmes: may need different durations per session
}
```

**Step 2 — Claude generates content:**

**System prompt (Executive Coaching):**
```
You are a senior executive coaching consultant. Generate a complete
onboarding package for a new coaching client.

Consultant profile:
- Firm: {firm_name}
- Approach: {approach}
- Tone: {default_tone}

IMPORTANT: Session dates are pre-calculated. Do NOT change dates.
Only assign type and focus to each session.

Respond with JSON:
{
  "welcome_email": { "subject": "...", "body": "..." },
  "questionnaire": { "questions": [{ "question": "...", "type": "text|scale|select|multiselect", "options": [], "category": "..." }] },
  "roadmap": { "milestones": [{ "week": 1, "phase": "...", "focus": "...", "milestone": "..." }] },
  "schedule": { "sessions": [{ "number": 1, "date": "...", "time": "...", "timezone": "...", "type": "...", "focus": "..." }] }
}
```

**System prompt (Organisational Programme):**
```
You are a senior organisational development consultant. Generate a
complete onboarding package for a new organisational client engagement.

Consultant profile:
- Firm: {firm_name}
- Approach: {approach}
- Tone: {default_tone}

IMPORTANT: Session/workshop dates are pre-calculated. Do NOT change
dates. Assign type, format, and focus to each.

Respond with JSON:
{
  "welcome_email": { "subject": "...", "body": "..." },
  "questionnaire": { "questions": [{ "question": "...", "type": "text|scale|select|multiselect", "options": [], "category": "..." }] },
  "roadmap": { "milestones": [{ "week": 1, "phase": "...", "workstream": "...", "focus": "...", "milestone": "...", "stakeholder_touchpoint": true|false }] },
  "schedule": { "sessions": [{ "number": 1, "date": "...", "time": "...", "timezone": "...", "type": "...", "format": "...", "focus": "...", "duration_minutes": 90 }] }
}
```

---

## Build Order (Detailed)

### Sprint 1 (Days 1–3): Project Setup + Auth
- [ ] Create Next.js project with App Router
- [ ] **Create CLAUDE.md in project root**
- [ ] Set up Supabase project (database + auth)
- [ ] Create database tables: consultants, clients
- [ ] Build signup and login pages
- [ ] Add auth context/provider
- [ ] Create protected route layout
- [ ] Build empty dashboard page
- [ ] Deploy to Vercel
- [ ] **Update CLAUDE.md** — mark Sprint 1 complete
- [ ] **Checkpoint:** Sign up, log in, see protected dashboard

### Sprint 2 (Days 4–7): Client Form + AI Generation (Path A only)
- [ ] Create remaining tables: welcome_emails, questionnaires, roadmaps, schedules
- [ ] Build "Add New Client" form with programme type selector (Path A fields active)
- [ ] Write deterministic session date generator
- [ ] Build /api/generate route with Executive Coaching prompts
- [ ] Add generation_version to all outputs on save
- [ ] Parse Claude JSON response, save to database
- [ ] Redirect to client view after generation
- [ ] **Update CLAUDE.md**
- [ ] **Checkpoint:** Add an executive coaching client, see AI-generated onboarding package

### Sprint 3 (Days 8–10): Dashboard + Client View
- [ ] Build client list (cards with programme type badge, status, name, date)
- [ ] Add filtering by programme type and status
- [ ] Add search
- [ ] Build client view with tabbed layout (Overview, Onboarding tabs)
- [ ] Display all four outputs with View, Edit, Copy
- [ ] Add Regenerate button per output
- [ ] Add status management
- [ ] Add delete/archive
- [ ] **Update CLAUDE.md** — mark Phase 1 complete
- [ ] **Checkpoint:** Full Phase 1 — working onboarding tool for executive coaching

### Sprint 4 (Days 11–15): Send, Share, Intelligence (Phase 2)
- [ ] Set up Resend API, build /api/send-email
- [ ] Add Send button with email editing and version history
- [ ] Build public questionnaire page (/q/[token]) with firm branding + "Powered by CoachFlow"
- [ ] Build questionnaire response handler
- [ ] **Build AI Client Intelligence Report** — /api/intelligence route
- [ ] Trigger intelligence generation when questionnaire completed
- [ ] Build Intelligence tab on client view (card layout, severity colours)
- [ ] Implement automated status updates
- [ ] Add PDF export for roadmap and schedule
- [ ] **Update CLAUDE.md**
- [ ] **Checkpoint:** Emails send, questionnaires shareable, intelligence reports generate automatically

### Sprint 5 (Days 16–19): Calendar + Notes + Briefs (Phase 3)
- [ ] Google Calendar OAuth flow
- [ ] /api/calendar/sync — create events for all sessions
- [ ] "Sync to Calendar" button on schedule
- [ ] Build session_notes CRUD and UI (Sessions tab)
- [ ] Build /api/briefs/generate
- [ ] Session brief display (card when session upcoming)
- [ ] Cron: auto-generate briefs, auto-update statuses
- [ ] **Update CLAUDE.md**
- [ ] **Checkpoint:** Calendar syncs, notes captured, briefs generate before sessions

### Sprint 6 (Days 20–23): Organisational Programme Path (Phase 4)
- [ ] Build Path B form fields (conditional on programme type selector)
- [ ] Write Organisational Programme AI prompts (all four outputs)
- [ ] Write Organisational Programme intelligence report prompt
- [ ] Handle workshop scheduling (variable durations, formats)
- [ ] Test full Path B flow end-to-end
- [ ] Add programme type filter to dashboard
- [ ] **Update CLAUDE.md**
- [ ] **Checkpoint:** Both programme paths fully functional

### Sprint 7 (Days 24–27): Polish + Growth (Phase 5)
- [ ] Build settings page (firm profile, templates)
- [ ] Template customisation per programme type
- [ ] Dashboard analytics
- [ ] UI polish — responsive, loading states, error handling, empty states
- [ ] Full end-to-end testing of both paths
- [ ] **Update CLAUDE.md** — mark all phases complete
- [ ] **Checkpoint:** Production-ready product

---

## What You'll Learn

| Skill | Where you learn it |
|-------|--------------------|
| Database design | 10+ tables, JSONB for flexible schemas, RLS, indexes |
| Authentication | Supabase Auth + Google OAuth |
| API integration | Claude API, Resend API, Google Calendar API |
| OAuth flows | Google Calendar connection |
| Multi-path architecture | One system serving two different workflows via programme_type branching |
| Hybrid AI architecture | Code for deterministic tasks, AI for creative/analytical tasks |
| AI prompt engineering | Domain-specific prompts, structured JSON, analysis vs generation |
| Cron jobs | Auto-generating briefs, auto-updating statuses |
| Dashboard UI | Filtering, programme type badges, tabbed views |
| Public forms | Shareable questionnaire without auth |
| File generation | PDF export |
| Version tracking | Email history, generation versions |
| Project configuration | CLAUDE.md as persistent AI context |

---

## Pricing Model

| Tier | Price | Includes |
|------|-------|----------|
| Free | £0/mo | 3 clients (Path A only), no email sending |
| Starter | £15/mo | 10 clients (both paths), email sending, questionnaire sharing |
| Pro | £39/mo | Unlimited clients, intelligence reports, calendar sync, session briefs |
| Firm | £99/mo | Multiple consultants, shared templates, analytics |

**Why higher than v2 pricing:** This is positioned for consultancy firms, not solo coaches. A firm billing clients £1k–50k per engagement can easily justify £39/mo for a tool that makes them look more professional and surfaces client intelligence.

---

## Notes

- **Create CLAUDE.md on Day 1.** Before any application code.
- **Build Path A first, completely.** Don't touch Path B until Sprints 1–5 are done.
- **The Intelligence Report is the product.** The onboarding package gets them in the door. The intelligence report is what makes them stay and pay. Invest time in the prompts.
- **Domain-specific prompts are non-negotiable.** "Create a coaching plan" produces generic output. "Create a 12-session executive coaching plan focused on leadership presence and stakeholder influence for a newly promoted VP" produces something a consultant would actually use.
- **The hybrid scheduling approach is non-negotiable.** Dates from code, content from AI.
- **Deploy after Sprint 1.** Live URL from day one.
- **Test with real scenarios.** Create 2-3 realistic clients per path: a C-suite executive coaching engagement, a mid-manager coaching programme, an organisational culture change programme, a leadership development programme. This makes your demo compelling and catches edge cases in the AI prompts.
- **The "Powered by CoachFlow" branding is free marketing.** Every client who fills a questionnaire sees it.
- **Write about the build.** "I built an AI client intelligence tool for coaching consultancies" is a strong story.
- **Product focus over feature count.** The feedback is clear: onboarding + intelligence is the wedge. Everything else supports that core. Don't get distracted by CRM features.
