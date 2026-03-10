import { notFound } from 'next/navigation'
import { createServiceRoleClient } from '@/lib/supabase-server'
import QuestionnaireForm from './QuestionnaireForm'

interface Props {
  params: Promise<{ token: string }>
}

export default async function QuestionnairePage({ params }: Props) {
  const { token } = await params
  const supabase = await createServiceRoleClient()

  const { data: questionnaire } = await supabase
    .from('questionnaires')
    .select(`
      id, questions, completed,
      clients (
        id, name,
        consultants ( firm_name )
      )
    `)
    .eq('share_link', token)
    .single()

  if (!questionnaire) notFound()

  const client = questionnaire.clients as unknown as {
    id: string
    name: string
    consultants: { firm_name: string | null } | null
  }
  const firmName = client?.consultants?.firm_name ?? 'CoachFlow'
  const questions = questionnaire.questions as Array<{
    question: string
    type: 'text' | 'scale' | 'select' | 'multiselect'
    options?: string[]
    category: string
  }>

  if (questionnaire.completed) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center">
        <div className="bg-white rounded-2xl border border-gray-200 p-12">
          <div className="text-4xl mb-4">✓</div>
          <h1 className="text-2xl font-bold mb-2">Already submitted</h1>
          <p className="text-gray-500">
            Your responses for {client?.name} have already been recorded. Thank you!
          </p>
        </div>
        <p className="mt-8 text-xs text-gray-400">
          Powered by{' '}
          <a href="/" className="underline hover:text-gray-600">
            CoachFlow
          </a>
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="text-center mb-10">
        <p className="text-sm font-medium text-indigo-600 mb-1">{firmName}</p>
        <h1 className="text-2xl font-bold">Coaching intake questionnaire</h1>
        <p className="text-gray-500 text-sm mt-2">
          Hi {client?.name} — please take a few minutes to complete this before your first session.
          Your answers will help your coach tailor the programme to you.
        </p>
      </div>

      <QuestionnaireForm token={token} questions={questions} clientName={client?.name ?? ''} />

      {/* Footer */}
      <p className="mt-10 text-center text-xs text-gray-400">
        Powered by{' '}
        <a href="/" className="underline hover:text-gray-600">
          CoachFlow
        </a>
      </p>
    </div>
  )
}
