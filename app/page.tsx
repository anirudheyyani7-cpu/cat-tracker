import { redirect } from 'next/navigation'

/**
 * Root page — middleware handles auth redirect,
 * but this provides a fallback to /dashboard for logged-in users.
 */
export default function RootPage() {
  redirect('/dashboard')
}
