'use client'

import { useState } from 'react'

interface Question {
  question: string
  type: 'text' | 'scale' | 'select' | 'multiselect'
  options?: string[]
  category: string
}

interface Props {
  token: string
  questions: Question[]
  clientName: string
}

export default function QuestionnaireForm({ token, questions, clientName }: Props) {
  const [answers, setAnswers] = useState<Record<number, unknown>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function setAnswer(index: number, value: unknown) {
    setAnswers(prev => ({ ...prev, [index]: value }))
  }

  function toggleMultiselect(index: number, option: string) {
    const current = (answers[index] as string[]) ?? []
    const updated = current.includes(option)
      ? current.filter(o => o !== option)
      : [...current, option]
    setAnswer(index, updated)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    // Build responses array matching questions order
    const responses = questions.map((q, i) => ({
      question: q.question,
      answer: answers[i] ?? '',
    }))

    const res = await fetch(`/api/questionnaire/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responses }),
    })

    const result = await res.json()

    if (result.error) {
      setError(result.error)
      setSubmitting(false)
      return
    }

    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
        <div className="text-4xl mb-4">✓</div>
        <h2 className="text-xl font-bold mb-2">Thank you, {clientName}!</h2>
        <p className="text-gray-500 text-sm">
          Your responses have been received. Your coach will review them before your first session.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {questions.map((q, i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-start gap-3 mb-4">
            <span className="flex-shrink-0 w-7 h-7 bg-indigo-100 text-indigo-700 rounded-full text-xs flex items-center justify-center font-semibold">
              {i + 1}
            </span>
            <div>
              <p className="font-medium text-gray-900">{q.question}</p>
              {q.category && (
                <p className="text-xs text-gray-400 mt-0.5">{q.category}</p>
              )}
            </div>
          </div>

          {q.type === 'text' && (
            <textarea
              value={(answers[i] as string) ?? ''}
              onChange={e => setAnswer(i, e.target.value)}
              placeholder="Your answer…"
              rows={4}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
            />
          )}

          {q.type === 'scale' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-gray-400 px-1">
                <span>1 — Not at all</span>
                <span>10 — Completely</span>
              </div>
              <div className="flex gap-2">
                {Array.from({ length: 10 }, (_, n) => n + 1).map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setAnswer(i, n)}
                    className={`flex-1 h-10 rounded-lg text-sm font-medium transition-colors border ${
                      answers[i] === n
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-indigo-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {q.type === 'select' && q.options && (
            <select
              value={(answers[i] as string) ?? ''}
              onChange={e => setAnswer(i, e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
            >
              <option value="">Select an option…</option>
              {q.options.map(opt => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          )}

          {q.type === 'multiselect' && q.options && (
            <div className="space-y-2">
              {q.options.map(opt => {
                const selected = ((answers[i] as string[]) ?? []).includes(opt)
                return (
                  <label
                    key={opt}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                        : 'bg-white border-gray-200 hover:border-indigo-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleMultiselect(i, opt)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span className="text-sm">{opt}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>
      ))}

      {error && (
        <p className="text-sm text-red-600 text-center">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {submitting ? 'Submitting…' : 'Submit questionnaire'}
      </button>
    </form>
  )
}
