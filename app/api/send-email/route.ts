import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createServerComponentClient } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const supabase = await createServerComponentClient()
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    const { emailId } = await request.json()
    if (!emailId) {
      return NextResponse.json({ data: null, error: 'emailId required' }, { status: 400 })
    }

    // Fetch email with client details (RLS ensures ownership)
    const { data: email } = await supabase
      .from('welcome_emails')
      .select('*, clients(id, name, email)')
      .eq('id', emailId)
      .single()

    if (!email) {
      return NextResponse.json({ data: null, error: 'Email not found' }, { status: 404 })
    }

    if (email.sent) {
      return NextResponse.json({ data: null, error: 'Email already sent' }, { status: 400 })
    }

    const clientData = email.clients as { id: string; name: string; email: string }

    // Append questionnaire link if available
    const { data: questionnaire } = await supabase
      .from('questionnaires')
      .select('share_link')
      .eq('client_id', clientData.id)
      .single()

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    let emailBody = email.body

    if (questionnaire?.share_link) {
      const questionnaireUrl = `${appUrl}/q/${questionnaire.share_link}`
      if (emailBody.includes('[QUESTIONNAIRE_LINK]')) {
        // Replace placeholder inserted by the AI prompt
        emailBody = emailBody.replace(/\[QUESTIONNAIRE_LINK\]/g, questionnaireUrl)
      } else {
        // Fallback for emails generated before the placeholder was added
        emailBody += `\n\nPlease complete your intake questionnaire here:\n${questionnaireUrl}`
      }
    }

    // Send via Resend
    await resend.emails.send({
      from: process.env.FROM_EMAIL ?? 'CoachFlow <onboarding@resend.dev>',
      to: clientData.email,
      subject: email.subject,
      text: emailBody,
    })

    // Mark as sent
    await supabase
      .from('welcome_emails')
      .update({ sent: true, sent_at: new Date().toISOString() })
      .eq('id', emailId)

    return NextResponse.json({ data: { sent: true }, error: null })
  } catch (err) {
    console.error('[/api/send-email]', err)
    return NextResponse.json(
      { data: null, error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
