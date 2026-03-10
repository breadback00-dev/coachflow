import Link from 'next/link'
import { Suspense } from 'react'
import { createServerComponentClient } from '@/lib/supabase-server'
import SignOutButton from './SignOutButton'
import DashboardFilters from './DashboardFilters'

const STATUS_STYLES: Record<string, string> = {
  onboarding: 'bg-yellow-100 text-yellow-800',
  ready: 'bg-blue-100 text-blue-800',
  active: 'bg-green-100 text-green-800',
  completed: 'bg-gray-100 text-gray-600',
  paused: 'bg-orange-100 text-orange-700',
}

interface Props {
  searchParams: Promise<{ status?: string; q?: string }>
}

export default async function DashboardPage({ searchParams }: Props) {
  const { status, q } = await searchParams
  const supabase = await createServerComponentClient()

  const {
    data: { session },
  } = await supabase.auth.getSession()

  let query = supabase
    .from('clients')
    .select('id, name, email, programme_type, status, start_date, programme_config')
    .eq('consultant_id', session!.user.id)
    .order('created_at', { ascending: false })

  if (status) query = query.eq('status', status)
  if (q) query = query.ilike('name', `%${q}%`)

  const [{ data: consultant }, { data: clients }] = await Promise.all([
    supabase
      .from('consultants')
      .select('firm_name, role_title')
      .eq('id', session!.user.id)
      .single(),
    query,
  ])

  const displayName =
    consultant?.firm_name ?? session!.user.email?.split('@')[0] ?? 'there'

  const isFiltered = !!(status || q)

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Header */}
      <header className="flex items-center justify-between mb-10">
        <span className="text-xl font-bold tracking-tight text-indigo-600">CoachFlow</span>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/new"
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
          >
            + Add new client
          </Link>
          <SignOutButton />
        </div>
      </header>

      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Welcome, {displayName}</h1>
        <p className="text-gray-500 mt-1">
          {clients?.length
            ? `${clients.length} client${clients.length === 1 ? '' : 's'}${isFiltered ? ' (filtered)' : ''}`
            : isFiltered
            ? 'No clients match your filters'
            : 'No clients yet'}
        </p>
      </div>

      {/* Filters — only shown when there are clients */}
      <Suspense fallback={null}>
        <DashboardFilters />
      </Suspense>

      {/* Client list */}
      {clients && clients.length > 0 ? (
        <div className="space-y-3">
          {clients.map(client => {
            const config = client.programme_config as Record<string, unknown>
            return (
              <Link
                key={client.id}
                href={`/dashboard/${client.id}`}
                className="block bg-white rounded-xl border border-gray-200 p-5 hover:border-indigo-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{client.name}</p>
                      <span className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full">
                        Executive Coaching
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {String(config?.job_title ?? '')} · starts{' '}
                      {new Date(client.start_date).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                      STATUS_STYLES[client.status] ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {client.status}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-16 text-center">
          {isFiltered ? (
            <>
              <p className="text-gray-500 font-medium">No clients match your filters</p>
              <p className="text-gray-400 text-sm mt-1">Try a different status or search term.</p>
              <Link
                href="/dashboard"
                className="mt-6 inline-block px-5 py-2.5 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                Clear filters
              </Link>
            </>
          ) : (
            <>
              <p className="text-gray-500 font-medium">No clients yet</p>
              <p className="text-gray-400 text-sm mt-1">
                Add your first client to generate an onboarding package in 30 seconds.
              </p>
              <Link
                href="/dashboard/new"
                className="mt-6 inline-block px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Add new client
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}
