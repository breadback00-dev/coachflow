'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  emailId: string
  clientName: string
  clientEmail: string
  alreadySent: boolean
}

export default function SendEmailButton({ emailId, clientName, clientEmail, alreadySent }: Props) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (alreadySent) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg">
        <span>✓</span> Sent
      </span>
    )
  }

  async function handleSend() {
    setSending(true)
    setError(null)

    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailId }),
    })

    const result = await res.json()

    if (result.error) {
      setError(result.error)
      setSending(false)
      setConfirming(false)
      return
    }

    router.refresh()
  }

  if (confirming) {
    return (
      <div className="flex flex-col items-end gap-2">
        <p className="text-xs text-gray-600">
          Send to <span className="font-medium">{clientName}</span> at{' '}
          <span className="font-medium">{clientEmail}</span>?
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSend}
            disabled={sending}
            className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {sending ? 'Sending…' : 'Yes, send now'}
          </button>
          <button
            onClick={() => setConfirming(false)}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    )
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="px-3 py-1.5 text-xs font-medium border border-indigo-300 text-indigo-700 rounded-lg hover:bg-indigo-50 transition-colors"
    >
      Send email
    </button>
  )
}
