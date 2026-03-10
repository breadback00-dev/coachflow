'use client'

import Link from 'next/link'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'sessions', label: 'Sessions' },
]

export default function ClientTabs({
  activeTab,
  clientId,
}: {
  activeTab: string
  clientId: string
}) {
  return (
    <div className="flex border-b border-gray-200">
      {TABS.map(tab => (
        <Link
          key={tab.id}
          href={`/dashboard/${clientId}?tab=${tab.id}`}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === tab.id
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  )
}
