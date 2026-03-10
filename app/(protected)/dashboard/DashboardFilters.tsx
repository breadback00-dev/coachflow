'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

const STATUSES = [
  { value: '', label: 'All clients' },
  { value: 'onboarding', label: 'Onboarding' },
  { value: 'ready', label: 'Ready' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
]

export default function DashboardFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentStatus = searchParams.get('status') ?? ''
  const currentQ = searchParams.get('q') ?? ''

  const updateParams = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) {
        params.set(key, value)
      } else {
        params.delete(key)
      }
      router.push(`/dashboard?${params.toString()}`)
    },
    [router, searchParams]
  )

  return (
    <div className="flex items-center gap-3 mb-6">
      <input
        type="text"
        placeholder="Search clients…"
        defaultValue={currentQ}
        onChange={e => updateParams('q', e.target.value)}
        className="flex-1 max-w-xs px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
      />
      <div className="flex items-center gap-2">
        {STATUSES.map(s => (
          <button
            key={s.value}
            onClick={() => updateParams('status', s.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
              currentStatus === s.value
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  )
}
