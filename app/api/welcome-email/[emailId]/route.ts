import { NextRequest, NextResponse } from 'next/server'
import { createServerComponentClient } from '@/lib/supabase-server'

interface Params {
  params: Promise<{ emailId: string }>
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { emailId } = await params
    const supabase = await createServerComponentClient()
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    const { subject, body } = await request.json()
    if (!subject || !body) {
      return NextResponse.json({ data: null, error: 'subject and body required' }, { status: 400 })
    }

    // Fetch current email (RLS ensures ownership via clients table)
    const { data: currentEmail } = await supabase
      .from('welcome_emails')
      .select('id, subject, body')
      .eq('id', emailId)
      .single()

    if (!currentEmail) {
      return NextResponse.json({ data: null, error: 'Email not found' }, { status: 404 })
    }

    // Get next version number
    const { data: latestVersion } = await supabase
      .from('email_versions')
      .select('version_number')
      .eq('welcome_email_id', emailId)
      .order('version_number', { ascending: false })
      .limit(1)
      .single()

    const nextVersionNum = (latestVersion?.version_number ?? 0) + 1

    // Save current version before overwriting
    await supabase.from('email_versions').insert({
      welcome_email_id: emailId,
      subject: currentEmail.subject,
      body: currentEmail.body,
      version_number: nextVersionNum,
    })

    // Update the email with new content
    const { data, error } = await supabase
      .from('welcome_emails')
      .update({ subject, body, edited: true })
      .eq('id', emailId)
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
