'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  clientId: string
  output: 'welcome_email' | 'questionnaire' | 'roadmap' | 'schedule'
}

export default function RegenerateOutputButton({ clientId, output }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    await fetch('/api/regenerate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId, output }),
    })
    router.refresh()
    setLoading(false)
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="text-xs text-gray-400 hover:text-indigo-600 disabled:opacity-50 transition-colors"
    >
      {loading ? 'Regenerating…' : 'Regenerate'}
    </button>
  )
}
