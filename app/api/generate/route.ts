import { NextRequest, NextResponse } from 'next/server'
import { createServerComponentClient } from '@/lib/supabase-server'
import { generateSessionDates, parseProgrammeDuration } from '@/lib/scheduling'
import { callClaude, parseClaudeJson } from '@/lib/claude'
import {
  buildExecutiveCoachingSystem,
  buildExecutiveCoachingUser,
} from '@/lib/prompts/executive-coaching'

// Allow up to 60s for AI generation on Vercel
export const maxDuration = 60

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

    const {
      // Shared fields
      programme_type,
      name,
      email,
      timezone,
      start_date,
      goals,
      additional_context,
      // Path A specific
      job_title,
      seniority,
      commissioning_party,
      sponsor_name,
      focus_areas,
      programme_duration,
      session_frequency,
      session_length,
      preferred_day,
      preferred_time,
    } = body

    // Basic validation
    if (!name || !email || !start_date || !goals || !job_title || !focus_areas?.length) {
      return NextResponse.json(
        { data: null, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Fetch consultant profile for AI context
    const { data: consultant } = await supabase
      .from('consultants')
      .select('firm_name, approach, default_tone')
      .eq('id', session.user.id)
      .single()

    // Insert client first to get the ID
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .insert({
        consultant_id: session.user.id,
        programme_type: programme_type ?? 'executive_coaching',
        name,
        email,
        timezone: timezone ?? 'Europe/London',
        start_date,
        goals,
        additional_context: additional_context || null,
        programme_config: {
          job_title,
          seniority,
          commissioning_party,
          sponsor_name: sponsor_name || null,
          focus_areas,
          programme_duration,
          session_frequency,
          session_length: Number(session_length),
          preferred_day: preferred_day || null,
          preferred_time: preferred_time || null,
        },
        status: 'onboarding',
      })
      .select()
      .single()

    if (clientError || !client) {
      return NextResponse.json(
        { data: null, error: clientError?.message ?? 'Failed to create client' },
        { status: 500 }
      )
    }

    // Generate session dates deterministically
    const numSessions = parseProgrammeDuration(programme_duration)
    const sessionDates = generateSessionDates(
      start_date,
      session_frequency,
      numSessions,
      preferred_day,
      preferred_time ?? 'morning',
      timezone ?? 'Europe/London',
      Number(session_length)
    )

    // Build prompts
    const systemPrompt = buildExecutiveCoachingSystem(
      consultant ?? { firm_name: null, approach: null, default_tone: 'warm and direct' }
    )
    const userPrompt = buildExecutiveCoachingUser(
      {
        name,
        email,
        job_title,
        seniority,
        goals,
        additional_context: additional_context || null,
        focus_areas,
        commissioning_party,
        sponsor_name: sponsor_name || null,
        programme_duration,
        session_frequency,
        session_length: Number(session_length),
      },
      sessionDates
    )

    // Call Claude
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
      // Keep the client — user can retry generation from the client view
      return NextResponse.json(
        { data: { clientId: client.id }, error: 'AI response could not be parsed. Your client was saved — use the Regenerate button to try again.' },
        { status: 500 }
      )
    }

    // Generate a share token for the questionnaire link
    const shareToken = crypto.randomUUID()

    // Save all four outputs
    await Promise.all([
      supabase.from('welcome_emails').insert({
        client_id: client.id,
        subject: parsed.welcome_email.subject,
        body: parsed.welcome_email.body,
        generation_version: 'v1',
      }),
      supabase.from('questionnaires').insert({
        client_id: client.id,
        questions: parsed.questionnaire.questions,
        share_link: shareToken,
        generation_version: 'v1',
      }),
      supabase.from('roadmaps').insert({
        client_id: client.id,
        milestones: parsed.roadmap.milestones,
        generation_version: 'v1',
      }),
      supabase.from('schedules').insert({
        client_id: client.id,
        sessions: parsed.schedule.sessions,
        generation_version: 'v1',
      }),
    ])

    return NextResponse.json({ data: { clientId: client.id }, error: null })
  } catch (err) {
    console.error('[/api/generate]', err)
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
