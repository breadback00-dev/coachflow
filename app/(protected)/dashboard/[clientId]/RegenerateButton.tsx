'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function RegenerateButton({ clientId }: { clientId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRegenerate() {
    setLoading(true)
    setError(null)

    const res = await fetch('/api/regenerate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId }),
    })

    const result = await res.json()

    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    // Refresh the page to show new outputs
    router.refresh()
    setLoading(false)
  }

  return (
    <div>
      <button
        onClick={handleRegenerate}
        disabled={loading}
        className="px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Regenerating… (~30s)' : 'Regenerate all'}
      </button>
      {error && (
        <p className="mt-2 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}
