import { NextRequest, NextResponse } from 'next/server'
import { createServerComponentClient } from '@/lib/supabase-server'
import { generateAndSaveIntelligence } from '@/lib/intelligence'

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

    const { clientId } = await request.json()
    if (!clientId) {
      return NextResponse.json({ data: null, error: 'clientId required' }, { status: 400 })
    }

    // Verify ownership
    const { data: client } = await supabase
      .from('clients')
      .select('id')
      .eq('id', clientId)
      .eq('consultant_id', session.user.id)
      .single()

    if (!client) {
      return NextResponse.json({ data: null, error: 'Client not found' }, { status: 404 })
    }

    const result = await generateAndSaveIntelligence(clientId, supabase)

    if (!result.success) {
      return NextResponse.json({ data: null, error: result.error }, { status: 400 })
    }

    return NextResponse.json({ data: { success: true }, error: null })
  } catch (err) {
    console.error('[/api/intelligence]', err)
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
