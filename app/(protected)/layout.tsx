import { redirect } from 'next/navigation'
import { createServerComponentClient } from '@/lib/supabase-server'
import { AuthProvider } from '@/lib/auth-context'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerComponentClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    redirect('/login')
  }

  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">{children}</div>
    </AuthProvider>
  )
}
