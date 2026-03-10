'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const FOCUS_AREAS = [
  'Leadership presence',
  'Delegation',
  'Communication',
  'Resilience',
  'Career transition',
  'Team dynamics',
  'Decision-making',
  'Stakeholder management',
]

const TIMEZONES = [
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
]

export default function NewClientPage() {
  const router = useRouter()
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [timezone, setTimezone] = useState('Europe/London')
  const [startDate, setStartDate] = useState('')
  const [goals, setGoals] = useState('')
  const [additionalContext, setAdditionalContext] = useState('')

  // Path A fields
  const [jobTitle, setJobTitle] = useState('')
  const [seniority, setSeniority] = useState('senior_leadership')
  const [commissioningParty, setCommissioningParty] = useState('self_funded')
  const [sponsorName, setSponsorName] = useState('')
  const [focusAreas, setFocusAreas] = useState<string[]>([])
  const [programmeDuration, setProgrammeDuration] = useState('6_sessions')
  const [sessionFrequency, setSessionFrequency] = useState('fortnightly')
  const [sessionLength, setSessionLength] = useState('60')
  const [preferredDay, setPreferredDay] = useState('')
  const [preferredTime, setPreferredTime] = useState('morning')

  function toggleFocusArea(area: string) {
    setFocusAreas(prev =>
      prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (focusAreas.length === 0) {
      setError('Select at least one coaching focus area.')
      return
    }
    setError(null)
    setGenerating(true)

    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        programme_type: 'executive_coaching',
        name,
        email,
        timezone,
        start_date: startDate,
        goals,
        additional_context: additionalContext,
        job_title: jobTitle,
        seniority,
        commissioning_party: commissioningParty,
        sponsor_name: sponsorName,
        focus_areas: focusAreas,
        programme_duration: programmeDuration,
        session_frequency: sessionFrequency,
        session_length: sessionLength,
        preferred_day: preferredDay,
        preferred_time: preferredTime,
      }),
    })

    const result = await res.json()

    if (result.error) {
      setError(result.error)
      setGenerating(false)
      return
    }

    router.push(`/dashboard/${result.data.clientId}`)
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="text-sm text-gray-500 hover:text-gray-800 mb-4 inline-block"
        >
          ← Back to dashboard
        </Link>
        <h1 className="text-2xl font-bold">Add new client</h1>
        <p className="text-gray-500 text-sm mt-1">
          Fill in the details below. CoachFlow will generate the full onboarding
          package in around 30 seconds.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section: Client details */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Client details</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Full name <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="James Parker"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="james@company.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Job title <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="text"
                value={jobTitle}
                onChange={e => setJobTitle(e.target.value)}
                placeholder="VP of Operations"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Seniority <span className="text-red-500">*</span>
              </label>
              <select
                value={seniority}
                onChange={e => setSeniority(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="c_suite">C-suite</option>
                <option value="senior_leadership">Senior leadership</option>
                <option value="mid_management">Mid-management</option>
                <option value="high_potential">High-potential</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Timezone <span className="text-red-500">*</span>
              </label>
              <select
                value={timezone}
                onChange={e => setTimezone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {TIMEZONES.map(tz => (
                  <option key={tz} value={tz}>
                    {tz.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Commissioned by <span className="text-red-500">*</span>
              </label>
              <select
                value={commissioningParty}
                onChange={e => setCommissioningParty(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="self_funded">Self-funded</option>
                <option value="organisation_sponsored">Organisation-sponsored</option>
              </select>
            </div>
          </div>

          {commissioningParty === 'organisation_sponsored' && (
            <div>
              <label className="block text-sm font-medium mb-1">Sponsor name / role</label>
              <input
                type="text"
                value={sponsorName}
                onChange={e => setSponsorName(e.target.value)}
                placeholder="Sarah Wells, HR Director"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}
        </section>

        {/* Section: Programme setup */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Programme setup</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Programme start date <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Number of sessions <span className="text-red-500">*</span>
              </label>
              <select
                value={programmeDuration}
                onChange={e => setProgrammeDuration(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="6_sessions">6 sessions</option>
                <option value="8_sessions">8 sessions</option>
                <option value="12_sessions">12 sessions</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Session frequency <span className="text-red-500">*</span>
              </label>
              <select
                value={sessionFrequency}
                onChange={e => setSessionFrequency(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="weekly">Weekly</option>
                <option value="fortnightly">Fortnightly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Session length <span className="text-red-500">*</span>
              </label>
              <select
                value={sessionLength}
                onChange={e => setSessionLength(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
                <option value="120">120 minutes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Preferred day{' '}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <select
                value={preferredDay}
                onChange={e => setPreferredDay(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">No preference</option>
                <option value="monday">Monday</option>
                <option value="tuesday">Tuesday</option>
                <option value="wednesday">Wednesday</option>
                <option value="thursday">Thursday</option>
                <option value="friday">Friday</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Preferred time <span className="text-red-500">*</span>
              </label>
              <select
                value={preferredTime}
                onChange={e => setPreferredTime(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="morning">Morning (9:00)</option>
                <option value="afternoon">Afternoon (14:00)</option>
                <option value="evening">Evening (18:00)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section: Coaching focus */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">
            Coaching focus areas <span className="text-red-500">*</span>
          </h2>
          <p className="text-sm text-gray-500">Select all that apply.</p>
          <div className="grid grid-cols-2 gap-2">
            {FOCUS_AREAS.map(area => (
              <label
                key={area}
                className="flex items-center gap-2 cursor-pointer text-sm p-2 rounded-lg hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={focusAreas.includes(area)}
                  onChange={() => toggleFocusArea(area)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                {area}
              </label>
            ))}
          </div>
        </section>

        {/* Section: Goals & context */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Goals & context</h2>

          <div>
            <label className="block text-sm font-medium mb-1">
              What should this coaching engagement achieve?{' '}
              <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={goals}
              onChange={e => setGoals(e.target.value)}
              placeholder="e.g. Develop executive presence ahead of a board-level promotion. Build confidence in stakeholder management and improve ability to delegate to direct reports."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Additional context{' '}
              <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={additionalContext}
              onChange={e => setAdditionalContext(e.target.value)}
              placeholder="Background, organisational politics, previous development experience, anything the AI should know."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
        </section>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={generating}
          className="w-full py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors text-sm"
        >
          {generating
            ? 'Generating onboarding package… (this takes ~30 seconds)'
            : 'Generate onboarding package'}
        </button>
      </form>
    </div>
  )
}
