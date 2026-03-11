import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServerComponentClient } from '@/lib/supabase-server'
import ClientTabs from './ClientTabs'
import RegenerateButton from './RegenerateButton'
import RegenerateOutputButton from './RegenerateOutputButton'
import StatusManager from './StatusManager'
import DeleteClientButton from './DeleteClientButton'
import CopyButton from './CopyButton'
import EmailEditor from './EmailEditor'
import SendEmailButton from './SendEmailButton'
import ReAnalyseButton from './ReAnalyseButton'

interface Props {
  params: Promise<{ clientId: string }>
  searchParams: Promise<{ tab?: string }>
}

// Severity badge styling
const SEVERITY: Record<string, string> = {
  high: 'bg-red-50 border-red-200 text-red-800',
  medium: 'bg-amber-50 border-amber-200 text-amber-800',
  low: 'bg-green-50 border-green-200 text-green-800',
}

function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span
      className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${SEVERITY[severity] ?? SEVERITY.low}`}
    >
      {severity}
    </span>
  )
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

  type Insights = {
    primary_goals?: Array<{ goal: string; evidence: string }>
    hidden_motivations?: Array<{ motivation: string; signal: string }>
    core_obstacles?: Array<{ obstacle: string; severity: string }>
    risk_factors?: Array<{ risk: string; severity: string; mitigation: string }>
    communication_style?: { preferences: string; approach_notes: string }
    recommended_approach?: { techniques: string[]; focus_sequence: string[]; rationale: string }
    first_session_questions?: string[]
    summary?: string
  }

  const insights = questionnaire?.ai_insights as Insights | null
  const hasResponses = questionnaire?.completed === true
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const questionnaireUrl = questionnaire?.share_link
    ? `${appUrl}/q/${questionnaire.share_link}`
    : null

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
        <div className="flex flex-col items-end gap-3">
          <StatusManager clientId={clientId} currentStatus={client.status} />
          <DeleteClientButton clientId={clientId} clientName={client.name} />
        </div>
      </div>

      {/* Intelligence summary banner — shown on all tabs when available */}
      {insights?.summary && (
        <div className="mb-6 rounded-xl bg-indigo-50 border border-indigo-200 p-4">
          <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-1">
            Intelligence summary
          </p>
          <p className="text-sm text-indigo-900">{insights.summary}</p>
        </div>
      )}

      {/* Banner: generation failed or not yet run */}
      {!hasOutputs && (
        <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
          <span className="text-amber-500 mt-0.5">⚠</span>
          <div>
            <p className="text-sm font-medium text-amber-800">Onboarding package not generated</p>
            <p className="text-sm text-amber-700 mt-0.5">
              Go to the Onboarding tab to generate the package.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <ClientTabs activeTab={tab} clientId={clientId} />

      {/* Tab content */}
      <div className="mt-6">
        {/* ── Overview ── */}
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

        {/* ── Onboarding ── */}
        {tab === 'onboarding' && (
          <div className="space-y-6">
            {/* Tab header */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {hasOutputs
                  ? 'AI-generated onboarding package.'
                  : 'No onboarding package generated yet.'}
              </p>
              <RegenerateButton
                clientId={clientId}
                label={hasOutputs ? 'Regenerate all' : 'Generate onboarding package'}
              />
            </div>

            {/* Welcome Email */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Welcome email</h2>
                <div className="flex items-center gap-3">
                  {email && (
                    <>
                      <CopyButton
                        text={`Subject: ${email.subject}\n\n${email.body}`}
                        label="Copy"
                      />
                      <RegenerateOutputButton clientId={clientId} output="welcome_email" />
                      <SendEmailButton
                        emailId={email.id}
                        clientName={client.name}
                        clientEmail={client.email}
                        alreadySent={email.sent}
                      />
                      <span className="text-xs text-gray-400">{email.generation_version}</span>
                    </>
                  )}
                </div>
              </div>
              {email ? (
                <EmailEditor
                  emailId={email.id}
                  initialSubject={email.subject}
                  initialBody={email.body}
                  edited={email.edited}
                  questionnaireUrl={questionnaireUrl ?? undefined}
                />
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>

            {/* Questionnaire */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Intake questionnaire</h2>
                <div className="flex items-center gap-3">
                  {questionnaire && (
                    <>
                      <CopyButton
                        text={(questionnaire.questions as Array<{ question: string }>)
                          ?.map((q, i) => `${i + 1}. ${q.question}`)
                          .join('\n')}
                        label="Copy questions"
                      />
                      <RegenerateOutputButton clientId={clientId} output="questionnaire" />
                      <span className="text-xs text-gray-400">
                        {(questionnaire.questions as unknown[])?.length ?? 0} questions
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Share link */}
              {questionnaireUrl && (
                <div className="mb-4 flex items-center gap-2 bg-gray-50 rounded-lg px-4 py-2.5">
                  <p className="text-xs text-gray-500 flex-1 truncate">{questionnaireUrl}</p>
                  <CopyButton text={questionnaireUrl} label="Copy link" />
                  {questionnaire?.completed && (
                    <span className="text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                      Completed
                    </span>
                  )}
                </div>
              )}

              {questionnaire?.questions ? (
                <ol className="space-y-4">
                  {(
                    questionnaire.questions as Array<{
                      question: string
                      type: string
                      category: string
                      options?: string[]
                    }>
                  ).map((q, i) => (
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
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>

            {/* Roadmap */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Coaching roadmap</h2>
                {roadmap && <RegenerateOutputButton clientId={clientId} output="roadmap" />}
              </div>
              {roadmap?.milestones ? (
                <div className="space-y-3">
                  {(
                    roadmap.milestones as Array<{
                      week: number
                      phase: string
                      focus: string
                      milestone: string
                    }>
                  ).map((m, i) => (
                    <div key={i} className="flex gap-4 items-start">
                      <div className="flex-shrink-0 w-16 text-xs text-gray-400 pt-0.5">
                        Wk {m.week}
                      </div>
                      <div className="flex-1 border-l-2 border-indigo-200 pl-4">
                        <p className="text-sm font-medium text-indigo-700">{m.phase}</p>
                        <p className="text-sm text-gray-700">{m.focus}</p>
                        <p className="text-xs text-gray-500 mt-0.5">Milestone: {m.milestone}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>

            {/* Schedule */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Session schedule</h2>
                {schedule && <RegenerateOutputButton clientId={clientId} output="schedule" />}
              </div>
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
                      {(
                        schedule.sessions as Array<{
                          number: number
                          date: string
                          time: string
                          type: string
                          focus: string
                          duration_minutes: number
                        }>
                      ).map((s, i) => (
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
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gray-400">Not generated yet.</p>
              )}
            </div>
          </div>
        )}

        {/* ── Intelligence ── */}
        {tab === 'intelligence' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {!hasResponses
                  ? 'Waiting for questionnaire responses before analysis can run.'
                  : insights
                  ? 'AI analysis of intake questionnaire responses.'
                  : 'Questionnaire completed — generate the intelligence report below.'}
              </p>
              {hasResponses && (
                <ReAnalyseButton clientId={clientId} hasInsights={!!insights} />
              )}
            </div>

            {!hasResponses && (
              <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
                <p className="text-gray-400 text-sm">
                  Intelligence report will be generated automatically when {client.name} completes
                  their intake questionnaire.
                </p>
                {questionnaireUrl && (
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <span className="text-xs text-gray-400 font-mono">{questionnaireUrl}</span>
                    <CopyButton text={questionnaireUrl} label="Copy link" />
                  </div>
                )}
              </div>
            )}

            {hasResponses && !insights && (
              <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
                <p className="text-gray-500 text-sm font-medium mb-1">Responses received</p>
                <p className="text-gray-400 text-sm">
                  Click &ldquo;Generate intelligence report&rdquo; to analyse the responses.
                </p>
              </div>
            )}

            {insights && (
              <>
                {/* Summary */}
                {insights.summary && (
                  <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5">
                    <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-1">
                      Summary
                    </p>
                    <p className="text-sm text-indigo-900">{insights.summary}</p>
                  </div>
                )}

                {/* Primary Goals */}
                {insights.primary_goals && insights.primary_goals.length > 0 && (
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="font-semibold mb-4">Primary goals</h3>
                    <div className="space-y-3">
                      {insights.primary_goals.map((g, i) => (
                        <div key={i} className="border-l-2 border-indigo-200 pl-4">
                          <p className="text-sm font-medium">{g.goal}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{g.evidence}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hidden Motivations */}
                {insights.hidden_motivations && insights.hidden_motivations.length > 0 && (
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="font-semibold mb-4">Hidden motivations</h3>
                    <div className="space-y-3">
                      {insights.hidden_motivations.map((m, i) => (
                        <div key={i} className="border-l-2 border-purple-200 pl-4">
                          <p className="text-sm font-medium">{m.motivation}</p>
                          <p className="text-xs text-gray-500 mt-0.5">Signal: {m.signal}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Core Obstacles + Risk Factors side by side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {insights.core_obstacles && insights.core_obstacles.length > 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                      <h3 className="font-semibold mb-4">Core obstacles</h3>
                      <div className="space-y-3">
                        {insights.core_obstacles.map((o, i) => (
                          <div
                            key={i}
                            className={`rounded-lg border p-3 ${SEVERITY[o.severity] ?? SEVERITY.low}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm">{o.obstacle}</p>
                              <SeverityBadge severity={o.severity} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {insights.risk_factors && insights.risk_factors.length > 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                      <h3 className="font-semibold mb-4">Risk factors</h3>
                      <div className="space-y-3">
                        {insights.risk_factors.map((r, i) => (
                          <div
                            key={i}
                            className={`rounded-lg border p-3 ${SEVERITY[r.severity] ?? SEVERITY.low}`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="text-sm font-medium">{r.risk}</p>
                              <SeverityBadge severity={r.severity} />
                            </div>
                            <p className="text-xs opacity-80">Mitigation: {r.mitigation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Communication Style */}
                {insights.communication_style && (
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="font-semibold mb-4">Communication & working style</h3>
                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Preferences</p>
                        <p className="text-gray-700">{insights.communication_style.preferences}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Approach notes</p>
                        <p className="text-gray-700">
                          {insights.communication_style.approach_notes}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recommended Approach */}
                {insights.recommended_approach && (
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="font-semibold mb-4">Recommended coaching approach</h3>
                    <p className="text-sm text-gray-700 mb-4">
                      {insights.recommended_approach.rationale}
                    </p>
                    {insights.recommended_approach.techniques.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 mb-2">Techniques</p>
                        <div className="flex flex-wrap gap-2">
                          {insights.recommended_approach.techniques.map((t, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {insights.recommended_approach.focus_sequence.length > 0 && (
                      <div>
                        <p className="text-xs text-gray-500 mb-2">Suggested sequence</p>
                        <ol className="space-y-1">
                          {insights.recommended_approach.focus_sequence.map((f, i) => (
                            <li key={i} className="flex gap-2 text-sm text-gray-700">
                              <span className="text-gray-400 w-4 flex-shrink-0">{i + 1}.</span>
                              {f}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}

                {/* First Session Questions */}
                {insights.first_session_questions && insights.first_session_questions.length > 0 && (
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="font-semibold mb-4">Questions for the first session</h3>
                    <ol className="space-y-3">
                      {insights.first_session_questions.map((q, i) => (
                        <li key={i} className="flex gap-3 text-sm">
                          <span className="flex-shrink-0 w-6 h-6 bg-gray-100 text-gray-600 rounded-full text-xs flex items-center justify-center font-medium">
                            {i + 1}
                          </span>
                          <span className="text-gray-700">{q}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── Sessions ── */}
        {tab === 'sessions' && (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 p-16 text-center">
            <p className="text-gray-400 text-sm">Session notes — coming in a future sprint.</p>
          </div>
        )}
      </div>
    </div>
  )
}
