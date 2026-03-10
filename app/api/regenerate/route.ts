import { NextRequest, NextResponse } from 'next/server'
import { createServerComponentClient } from '@/lib/supabase-server'
import { generateSessionDates, parseProgrammeDuration } from '@/lib/scheduling'
import { callClaude, parseClaudeJson } from '@/lib/claude'
import {
  buildExecutiveCoachingSystem,
  buildExecutiveCoachingUser,
} from '@/lib/prompts/executive-coaching'

export const maxDuration = 60

type OutputType = 'welcome_email' | 'questionnaire' | 'roadmap' | 'schedule'

function nextVersion(current: string | null | undefined): string {
  const num = parseInt((current ?? 'v0').replace('v', '')) || 0
  return `v${num + 1}`
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerComponentClient()
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { clientId, output } = body as { clientId: string; output?: OutputType }

    if (!clientId) {
      return NextResponse.json({ data: null, error: 'clientId required' }, { status: 400 })
    }

    // Fetch client (RLS ensures it belongs to this consultant)
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .eq('consultant_id', session.user.id)
      .single()

    if (clientError || !client) {
      return NextResponse.json({ data: null, error: 'Client not found' }, { status: 404 })
    }

    const { data: consultant } = await supabase
      .from('consultants')
      .select('firm_name, approach, default_tone')
      .eq('id', session.user.id)
      .single()

    const cfg = client.programme_config as Record<string, unknown>

    const numSessions = parseProgrammeDuration(String(cfg.programme_duration ?? '6_sessions'))
    const sessionDates = generateSessionDates(
      client.start_date,
      String(cfg.session_frequency ?? 'fortnightly') as 'weekly' | 'fortnightly' | 'monthly',
      numSessions,
      cfg.preferred_day ? String(cfg.preferred_day) : undefined,
      String(cfg.preferred_time ?? 'morning'),
      client.timezone,
      Number(cfg.session_length ?? 60)
    )

    const systemPrompt = buildExecutiveCoachingSystem(
      consultant ?? { firm_name: null, approach: null, default_tone: 'warm and direct' }
    )
    const userPrompt = buildExecutiveCoachingUser(
      {
        name: client.name,
        email: client.email,
        job_title: String(cfg.job_title ?? ''),
        seniority: String(cfg.seniority ?? 'senior_leadership'),
        goals: client.goals,
        additional_context: client.additional_context,
        focus_areas: (cfg.focus_areas as string[]) ?? [],
        commissioning_party: String(cfg.commissioning_party ?? 'self_funded'),
        sponsor_name: cfg.sponsor_name ? String(cfg.sponsor_name) : null,
        programme_duration: String(cfg.programme_duration ?? '6_sessions'),
        session_frequency: String(cfg.session_frequency ?? 'fortnightly'),
        session_length: Number(cfg.session_length ?? 60),
      },
      sessionDates
    )

    const rawResponse = await callClaude(systemPrompt, userPrompt)

    let parsed: {
      welcome_email: { subject: string; body: string }
      questionnaire: { questions: unknown[] }
      roadmap: { milestones: unknown[] }
      schedule: { sessions: unknown[] }
    }

    try {
      parsed = parseClaudeJson(rawResponse)
    } catch {
      return NextResponse.json(
        { data: null, error: 'AI response could not be parsed. Please try again.' },
        { status: 500 }
      )
    }

    if (output) {
      // Per-output regeneration
      switch (output) {
        case 'welcome_email': {
          const { data: existing } = await supabase
            .from('welcome_emails')
            .select('generation_version')
            .eq('client_id', clientId)
            .single()
          await supabase.from('welcome_emails').delete().eq('client_id', clientId)
          await supabase.from('welcome_emails').insert({
            client_id: clientId,
            subject: parsed.welcome_email.subject,
            body: parsed.welcome_email.body,
            generation_version: nextVersion(existing?.generation_version),
          })
          break
        }
        case 'questionnaire': {
          // Preserve share_link, responses, completed, ai_insights — only update questions
          const { data: existing } = await supabase
            .from('questionnaires')
            .select('id, share_link, generation_version')
            .eq('client_id', clientId)
            .single()
          if (existing) {
            await supabase
              .from('questionnaires')
              .update({
                questions: parsed.questionnaire.questions,
                generation_version: nextVersion(existing.generation_version),
              })
              .eq('id', existing.id)
          } else {
            await supabase.from('questionnaires').insert({
              client_id: clientId,
              questions: parsed.questionnaire.questions,
              share_link: crypto.randomUUID(),
              generation_version: 'v1',
            })
          }
          break
        }
        case 'roadmap': {
          const { data: existing } = await supabase
            .from('roadmaps')
            .select('generation_version')
            .eq('client_id', clientId)
            .single()
          await supabase.from('roadmaps').delete().eq('client_id', clientId)
          await supabase.from('roadmaps').insert({
            client_id: clientId,
            milestones: parsed.roadmap.milestones,
            generation_version: nextVersion(existing?.generation_version),
          })
          break
        }
        case 'schedule': {
          const { data: existing } = await supabase
            .from('schedules')
            .select('generation_version')
            .eq('client_id', clientId)
            .single()
          await supabase.from('schedules').delete().eq('client_id', clientId)
          await supabase.from('schedules').insert({
            client_id: clientId,
            sessions: parsed.schedule.sessions,
            generation_version: nextVersion(existing?.generation_version),
          })
          break
        }
      }
    } else {
      // Regenerate all — delete existing, insert fresh
      const shareToken = crypto.randomUUID()
      await Promise.all([
        supabase.from('welcome_emails').delete().eq('client_id', clientId),
        supabase.from('questionnaires').delete().eq('client_id', clientId),
        supabase.from('roadmaps').delete().eq('client_id', clientId),
        supabase.from('schedules').delete().eq('client_id', clientId),
      ])
      await Promise.all([
        supabase.from('welcome_emails').insert({
          client_id: clientId,
          subject: parsed.welcome_email.subject,
          body: parsed.welcome_email.body,
          generation_version: 'v2',
        }),
        supabase.from('questionnaires').insert({
          client_id: clientId,
          questions: parsed.questionnaire.questions,
          share_link: shareToken,
          generation_version: 'v2',
        }),
        supabase.from('roadmaps').insert({
          client_id: clientId,
          milestones: parsed.roadmap.milestones,
          generation_version: 'v2',
        }),
        supabase.from('schedules').insert({
          client_id: clientId,
          sessions: parsed.schedule.sessions,
          generation_version: 'v2',
        }),
      ])
    }

    return NextResponse.json({ data: { clientId }, error: null })
  } catch (err) {
    console.error('[/api/regenerate]', err)
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
