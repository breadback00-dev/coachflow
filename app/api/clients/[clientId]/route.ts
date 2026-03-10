import { NextRequest, NextResponse } from 'next/server'
import { createServerComponentClient } from '@/lib/supabase-server'

interface Params {
  params: Promise<{ clientId: string }>
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { clientId } = await params
    const supabase = await createServerComponentClient()
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { status } = body

    const validStatuses = ['onboarding', 'ready', 'active', 'completed', 'paused']
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json({ data: null, error: 'Invalid status' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('clients')
      .update({ status })
      .eq('id', clientId)
      .eq('consultant_id', session.user.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, error: null })
  } catch (err) {
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { clientId } = await params
    const supabase = await createServerComponentClient()
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    // Delete child records first, then the client (RLS enforced)
    await Promise.all([
      supabase.from('welcome_emails').delete().eq('client_id', clientId),
      supabase.from('questionnaires').delete().eq('client_id', clientId),
      supabase.from('roadmaps').delete().eq('client_id', clientId),
      supabase.from('schedules').delete().eq('client_id', clientId),
    ])

    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', clientId)
      .eq('consultant_id', session.user.id)

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: { deleted: true }, error: null })
  } catch (err) {
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
