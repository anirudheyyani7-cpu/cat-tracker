/**
 * Layout for all authenticated app pages.
 * Provides: ThemeProvider, AttemptProvider, BottomNav (mobile), SidebarNav (desktop).
 * Checks auth server-side and redirects to /login if unauthenticated.
 */

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ThemeProvider } from '@/components/features/shared/ThemeProvider'
import { AttemptProvider } from '@/components/features/shared/AttemptProvider'
import { BottomNav } from '@/components/features/shared/BottomNav'
import { SidebarNav } from '@/components/features/shared/SidebarNav'
import { ServiceWorkerRegistrar } from '@/components/features/shared/ServiceWorkerRegistrar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <ThemeProvider>
      <AttemptProvider userId={user.id}>
        <div className="flex min-h-screen bg-background">
          {/* Desktop sidebar */}
          <SidebarNav />

          {/* Main content area */}
          <main className="flex-1 lg:ml-60 pb-20 lg:pb-0">
            <div className="max-w-2xl mx-auto px-4 py-4 lg:px-6 lg:py-6">
              {children}
            </div>
          </main>

          {/* Mobile bottom nav */}
          <BottomNav />
        </div>
        <ServiceWorkerRegistrar />
      </AttemptProvider>
    </ThemeProvider>
  )
}
