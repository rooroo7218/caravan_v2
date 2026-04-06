import { redirect } from 'next/navigation'

export default async function RootPage() {
  // Middleware handles auth redirect when Supabase is configured.
  // Fall through to login by default.
  redirect('/login')
}
