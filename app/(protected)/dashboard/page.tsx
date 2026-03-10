import { createServerComponentClient } from '@/lib/supabase-server'
import SignOutButton from './SignOutButton'

export default async function DashboardPage() {
  const supabase = await createServerComponentClient()

  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Try to get the consultant profile (may not exist yet if just signed up)
  const { data: consultant } = await supabase
    .from('consultants')
    .select('firm_name, role_title')
    .eq('id', session!.user.id)
    .single()

  const displayName =
    consultant?.firm_name ?? session!.user.email?.split('@')[0] ?? 'there'

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Header */}
      <header className="flex items-center justify-between mb-10">
        <div>
          <span className="text-xl font-bold tracking-tight text-indigo-600">
            CoachFlow
          </span>
          {consultant?.role_title && (
            <span className="ml-2 text-sm text-gray-400">{consultant.role_title}</span>
          )}
        </div>
        <SignOutButton />
      </header>

      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Welcome, {displayName}</h1>
        <p className="text-gray-500 mt-1">
          Your client dashboard — onboarding packages and intelligence reports.
        </p>
      </div>

      {/* Empty state — clients list comes in Sprint 3 */}
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-16 text-center">
        <p className="text-gray-400 text-sm">No clients yet.</p>
        <p className="text-gray-400 text-sm mt-1">
          Add your first client to generate an onboarding package.
        </p>
        <button
          disabled
          className="mt-6 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg opacity-40 cursor-not-allowed"
        >
          Add new client
        </button>
        <p className="mt-2 text-xs text-gray-400">Coming in Sprint 2</p>
      </div>
    </div>
  )
}
