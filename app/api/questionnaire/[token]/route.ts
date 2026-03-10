import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase-server'
import { generateAndSaveIntelligence } from '@/lib/intelligence'

export const maxDuration = 60

interface Params {
  params: Promise<{ token: string }>
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { token } = await params
    const supabase = await createServiceRoleClient()

    const { data: questionnaire } = await supabase
      .from('questionnaires')
      .select(`
        id, questions, completed,
        clients ( id, name, consultant_id,
          consultants ( firm_name )
        )
      `)
      .eq('share_link', token)
      .single()

    if (!questionnaire) {
      return NextResponse.json({ data: null, error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({ data: questionnaire, error: null })
  } catch (err) {
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { token } = await params
    const supabase = await createServiceRoleClient()

    const { data: questionnaire } = await supabase
      .from('questionnaires')
      .select('id, client_id, completed')
      .eq('share_link', token)
      .single()

    if (!questionnaire) {
      return NextResponse.json({ data: null, error: 'Not found' }, { status: 404 })
    }

    if (questionnaire.completed) {
      return NextResponse.json({ data: null, error: 'Already completed' }, { status: 400 })
    }

    const { responses } = await request.json()

    // Save responses and mark completed
    await supabase
      .from('questionnaires')
      .update({
        responses,
        completed: true,
        completed_at: new Date().toISOString(),
      })
      .eq('id', questionnaire.id)

    // Auto-update client status to "ready"
    await supabase
      .from('clients')
      .update({ status: 'ready' })
      .eq('id', questionnaire.client_id)

    // Trigger AI intelligence generation (non-blocking — fallback is the Re-analyse button)
    generateAndSaveIntelligence(questionnaire.client_id, supabase).catch(err =>
      console.error('[intelligence auto-generate]', err)
    )

    return NextResponse.json({ data: { success: true }, error: null })
  } catch (err) {
    console.error('[/api/questionnaire]', err)
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
