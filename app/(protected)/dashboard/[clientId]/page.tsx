import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServerComponentClient } from '@/lib/supabase-server'
import ClientTabs from './ClientTabs'
import RegenerateButton from './RegenerateButton'

interface Props {
  params: Promise<{ clientId: string }>
  searchParams: Promise<{ tab?: string }>
}

export default async function ClientPage({ params, searchParams }: Props) {
  const { clientId } = await params
  const { tab = 'overview' } = await searchParams
  const supabase = await createServerComponentClient()

  const [
    { data: client },
    { data: email },
    { data: questionnaire },
    { data: roadmap },
    { data: schedule },
  ] = await Promise.all([
    supabase.from('clients').select('*').eq('id', clientId).single(),
    supabase.from('welcome_emails').select('*').eq('client_id', clientId).single(),
    supabase.from('questionnaires').select('*').eq('client_id', clientId).single(),
    supabase.from('roadmaps').select('*').eq('client_id', clientId).single(),
    supabase.from('schedules').select('*').eq('client_id', clientId).single(),
  ])

  if (!client) notFound()

  const config = client.programme_config as Record<string, unknown>
  const hasOutputs = !!(email || questionnaire || roadmap || schedule)

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link
            href="/dashboard"
            className="text-sm text-gray-500 hover:text-gray-800 mb-2 inline-block"
          >
            ← Dashboard
          </Link>
          <h1 className="text-2xl font-bold">{client.name}</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {String(config.job_title ?? '')} ·{' '}
            {String(config.seniority ?? '').replace(/_/g, ' ')}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
            client.status === 'onboarding'
              ? 'bg-yellow-100 text-yellow-800'
              : client.status === 'active'
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          {client.status}
        </span>
      </div>

      {/* Banner: generation failed or not yet run */}
      {!hasOutputs && (
        <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="text-amber-500 mt-0.5">⚠</span>
            <div>
              <p className="text-sm font-medium text-amber-800">
                Onboarding package not generated
              </p>
              <p className="text-sm text-amber-700 mt-0.5">
                Client details saved. Go to the Onboarding tab to generate the package.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <ClientTabs activeTab={tab} clientId={clientId} />

      {/* Tab content */}
      <div className="mt-6">
        {tab === 'overview' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold mb-3">Programme details</h2>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
                <div>
                  <dt className="text-gray-500">Start date</dt>
                  <dd className="font-medium">{client.start_date}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Duration</dt>
                  <dd className="font-medium">
                    {String(config.programme_duration ?? '').replace(/_/g, ' ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">Frequency</dt>
                  <dd className="font-medium capitalize">
                    {String(config.session_frequency ?? '')}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">Session length</dt>
                  <dd className="font-medium">{String(config.session_length ?? '')} min</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Email</dt>
                  <dd className="font-medium">{client.email}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Timezone</dt>
                  <dd className="font-medium">{client.timezone}</dd>
                </div>
              </dl>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold mb-2">Goals</h2>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{client.goals}</p>
              {client.additional_context && (
                <>
                  <h2 className="font-semibold mb-2 mt-4">Additional context</h2>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">
                    {client.additional_context}
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'onboarding' && (
          <div className="space-y-6">
            {/* Onboarding tab header with contextual action */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {hasOutputs
                  ? 'AI-generated onboarding package. Regenerate any output if needed.'
                  : 'No onboarding package generated yet.'}
              </p>
              <RegenerateButton
                clientId={clientId}
                label={hasOutputs ? 'Regenerate onboarding package' : 'Generate onboarding package'}
              />
            </div>

            {/* Welcome Email */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Welcome email</h2>
                {email && (
                  <span className="text-xs text-gray-400">
                    {email.generation_version}
                  </span>
                )}
              </div>
              {email ? (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Subject</p>
                  <p className="text-sm font-medium mb-4">{email.subject}</p>
                  <p className="text-xs text-gray-500 mb-1">Body</p>
                  <div className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4">
                    {email.body}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>

            {/* Questionnaire */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Intake questionnaire</h2>
                {questionnaire && (
                  <span className="text-xs text-gray-400">
                    {(questionnaire.questions as unknown[])?.length ?? 0} questions
                  </span>
                )}
              </div>
              {questionnaire?.questions ? (
                <ol className="space-y-4">
                  {(questionnaire.questions as Array<{ question: string; type: string; category: string; options?: string[] }>).map(
                    (q, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-700 rounded-full text-xs flex items-center justify-center font-medium">
                          {i + 1}
                        </span>
                        <div>
                          <p className="text-sm">{q.question}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {q.type}
                            {q.category ? ` · ${q.category}` : ''}
                          </p>
                          {q.options && q.options.length > 0 && (
                            <p className="text-xs text-gray-500 mt-1">
                              Options: {q.options.join(', ')}
                            </p>
                          )}
                        </div>
                      </li>
                    )
                  )}
                </ol>
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>

            {/* Roadmap */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold mb-4">Coaching roadmap</h2>
              {roadmap?.milestones ? (
                <div className="space-y-3">
                  {(roadmap.milestones as Array<{ week: number; phase: string; focus: string; milestone: string }>).map(
                    (m, i) => (
                      <div key={i} className="flex gap-4 items-start">
                        <div className="flex-shrink-0 w-16 text-xs text-gray-400 pt-0.5">
                          Wk {m.week}
                        </div>
                        <div className="flex-1 border-l-2 border-indigo-200 pl-4">
                          <p className="text-sm font-medium text-indigo-700">{m.phase}</p>
                          <p className="text-sm text-gray-700">{m.focus}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Milestone: {m.milestone}
                          </p>
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>

            {/* Schedule */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold mb-4">Session schedule</h2>
              {schedule?.sessions ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                        <th className="pb-2 font-medium">#</th>
                        <th className="pb-2 font-medium">Date</th>
                        <th className="pb-2 font-medium">Time</th>
                        <th className="pb-2 font-medium">Type</th>
                        <th className="pb-2 font-medium">Focus</th>
                        <th className="pb-2 font-medium">Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(schedule.sessions as Array<{ number: number; date: string; time: string; type: string; focus: string; duration_minutes: number }>).map(
                        (s, i) => (
                          <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                            <td className="py-2 text-gray-400">{s.number}</td>
                            <td className="py-2 font-medium">{s.date}</td>
                            <td className="py-2">{s.time}</td>
                            <td className="py-2">
                              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-xs">
                                {s.type}
                              </span>
                            </td>
                            <td className="py-2 text-gray-700">{s.focus}</td>
                            <td className="py-2 text-gray-500">{s.duration_minutes}m</td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>
          </div>
        )}

        {(tab === 'intelligence' || tab === 'sessions') && (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 p-16 text-center">
            <p className="text-gray-400 text-sm">
              {tab === 'intelligence' ? 'Intelligence report' : 'Session notes'} — coming in a
              future sprint.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
