/**
 * Layout for unauthenticated pages (login, signup).
 * Centered single-column layout — no nav bar.
 */
import { ThemeProvider } from '@/components/features/shared/ThemeProvider'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </ThemeProvider>
  )
}
