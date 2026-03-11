'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  emailId: string
  initialSubject: string
  initialBody: string
  edited: boolean
  questionnaireUrl?: string
}

export default function EmailEditor({ emailId, initialSubject, initialBody, edited, questionnaireUrl }: Props) {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [subject, setSubject] = useState(initialSubject)
  const [body, setBody] = useState(initialBody)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setSaving(true)
    setError(null)

    const res = await fetch(`/api/welcome-email/${emailId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, body }),
    })

    const result = await res.json()

    if (result.error) {
      setError(result.error)
      setSaving(false)
      return
    }

    setIsEditing(false)
    setSaving(false)
    router.refresh()
  }

  function handleCancel() {
    setSubject(initialSubject)
    setBody(initialBody)
    setIsEditing(false)
    setError(null)
  }

  if (isEditing) {
    return (
      <div className="space-y-4">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Body</label>
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            rows={16}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none font-mono"
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-gray-500">Subject</p>
        {edited && <span className="text-xs text-gray-400">Edited</span>}
      </div>
      <p className="text-sm font-medium mb-4">{subject}</p>
      <p className="text-xs text-gray-500 mb-1">Body</p>
      <div className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4 mb-4">
        {questionnaireUrl
          ? body.replace(/\[QUESTIONNAIRE_LINK\]/g, questionnaireUrl)
          : body}
      </div>
      <button
        onClick={() => setIsEditing(true)}
        className="text-xs text-gray-400 hover:text-indigo-600 transition-colors"
      >
        Edit email
      </button>
    </div>
  )
}
