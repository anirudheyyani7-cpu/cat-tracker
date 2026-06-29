/**
 * Browser-side Supabase client.
 * Use this in Client Components and custom hooks.
 * For Server Components / API routes use the server client instead.
 */
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
