import type { GeneratedSession } from '@/lib/scheduling'

interface ConsultantContext {
  firm_name: string | null
  approach: string | null
  default_tone: string | null
}

interface ClientContext {
  name: string
  email: string
  job_title: string
  seniority: string
  goals: string
  additional_context: string | null
  focus_areas: string[]
  commissioning_party: string
  sponsor_name: string | null
  programme_duration: string
  session_frequency: string
  session_length: number
}

export function buildExecutiveCoachingSystem(consultant: ConsultantContext): string {
  return `You are a senior executive coaching consultant generating a complete onboarding package for a new coaching client.

Consultant profile:
- Firm: ${consultant.firm_name ?? 'Independent consultant'}
- Approach: ${consultant.approach ?? 'Evidence-based coaching'}
- Tone: ${consultant.default_tone ?? 'warm and direct'}

CRITICAL: Session dates below are pre-calculated. Return them EXACTLY as given — do not alter any date, time, or timezone.

Respond with a single valid JSON object only. No markdown fences. No explanation. No text before or after the JSON.

Required schema:
{
  "welcome_email": {
    "subject": "string",
    "body": "string — plain text with \\n for line breaks, professional and personalised"
  },
  "questionnaire": {
    "questions": [
      {
        "question": "string",
        "type": "text | scale | select | multiselect",
        "options": ["string"] or null,
        "category": "string"
      }
    ]
  },
  "roadmap": {
    "milestones": [
      {
        "week": number,
        "phase": "string",
        "focus": "string",
        "milestone": "string"
      }
    ]
  },
  "schedule": {
    "sessions": [
      {
        "number": number,
        "date": "YYYY-MM-DD",
        "time": "HH:MM",
        "timezone": "string",
        "type": "string",
        "focus": "string",
        "duration_minutes": number
      }
    ]
  }
}`
}

export function buildExecutiveCoachingUser(
  client: ClientContext,
  sessions: GeneratedSession[]
): string {
  const focusStr = client.focus_areas.join(', ')
  const commissionStr =
    client.commissioning_party === 'organisation_sponsored'
      ? `Organisation-sponsored${client.sponsor_name ? ` (sponsor: ${client.sponsor_name})` : ''}`
      : 'Self-funded'

  const sessionLines = sessions
    .map(s => `  Session ${s.number}: ${s.date} at ${s.time} ${s.timezone} (${s.duration_minutes} min)`)
    .join('\n')

  return `Generate a complete executive coaching onboarding package for this client.

CLIENT DETAILS
- Name: ${client.name}
- Email: ${client.email}
- Job title: ${client.job_title}
- Seniority: ${client.seniority.replace(/_/g, ' ')}
- Commissioned by: ${commissionStr}

PROGRAMME
- Focus areas: ${focusStr}
- Duration: ${client.programme_duration.replace(/_/g, ' ')}
- Frequency: ${client.session_frequency}
- Session length: ${client.session_length} minutes

GOALS & CONTEXT
${client.goals}${client.additional_context ? `\n\nAdditional context:\n${client.additional_context}` : ''}

PRE-CALCULATED SESSION DATES — return these exactly in the schedule:
${sessionLines}

Generate:
1. Welcome email — personalised to ${client.name}, warm and professional, explains the programme and next steps. Include the exact placeholder text [QUESTIONNAIRE_LINK] at the point in the email where the questionnaire link should appear (e.g. "Please complete your intake questionnaire here: [QUESTIONNAIRE_LINK]"). Do not invent a URL — use the placeholder exactly.
2. Intake questionnaire — 8–12 questions tailored to this coachee's seniority (${client.seniority.replace(/_/g, ' ')}), focus areas (${focusStr}), and goals. Mix of text, scale, and select question types.
3. Coaching roadmap — 5–6 named phases from Discovery through Close, with a milestone per phase
4. Session schedule — assign a type (e.g. Discovery, Regular, Mid-Point Review, Final Review) and specific focus to each pre-calculated session`
}
