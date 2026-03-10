'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const STATUSES = [
  { value: 'onboarding', label: 'Onboarding' },
  { value: 'ready', label: 'Ready' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
]

interface Props {
  clientId: string
  currentStatus: string
}

export default function StatusManager({ clientId, currentStatus }: Props) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  async function handleChange(newStatus: string) {
    if (newStatus === currentStatus) return
    setSaving(true)
    await fetch(`/api/clients/${clientId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    router.refresh()
    setSaving(false)
  }

  return (
    <select
      defaultValue={currentStatus}
      onChange={e => handleChange(e.target.value)}
      disabled={saving}
      className="text-xs font-medium border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-50 cursor-pointer"
    >
      {STATUSES.map(s => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  )
}
