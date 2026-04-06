export const dynamic = 'force-dynamic'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { CrewStrip } from '@/components/caravan/CrewStrip'
import { PromptCard } from '@/components/caravan/PromptCard'
import { ProgressTrail } from '@/components/caravan/ProgressTrail'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = createAdminClient()

  // Find most recent active or pending caravan for this user
  const { data: memberships } = await db
    .from('caravan_members')
    .select('caravan_id')
    .eq('user_id', user.id)
    .eq('status', 'confirmed')

  console.log('DEBUG user.id:', user.id)
  console.log('DEBUG memberships:', JSON.stringify(memberships))

  let activeCaravan = null
  if (memberships && memberships.length > 0) {
    const { data, error } = await db
      .from('caravans')
      .select('*')
      .in('id', memberships.map((m: { caravan_id: string }) => m.caravan_id))
      .in('status', ['active', 'pending'])
      .order('created_at', { ascending: false })
      .limit(1)
    console.log('DEBUG caravans via membership:', JSON.stringify(data), 'error:', JSON.stringify(error))
    activeCaravan = data?.[0] ?? null
  }

  // Fallback: creator_id lookup
  if (!activeCaravan) {
    const { data: created, error: err2 } = await db
      .from('caravans')
      .select('*')
      .eq('creator_id', user.id)
      .in('status', ['active', 'pending'])
      .order('created_at', { ascending: false })
      .limit(1)
    console.log('DEBUG caravans via creator:', JSON.stringify(created), 'error:', JSON.stringify(err2))
    activeCaravan = created?.[0] ?? null
  }

  console.log('DEBUG activeCaravan:', JSON.stringify(activeCaravan))

  if (!activeCaravan) {
    return (
      <div className="min-h-screen bg-[#faf3e8] flex flex-col items-center justify-center px-6 text-center">
        <div className="text-6xl mb-6">🏕️</div>
        <h1 className="text-2xl font-bold text-[#2a2118] mb-2">No journeys yet</h1>
        <p className="text-sm text-[#7a6e60] mb-8 max-w-xs">
          Start a Caravan with your closest friends. Pick a theme, set a duration, and hit the road.
        </p>
        <Link
          href="/caravan/create"
          className="bg-[#2a2118] text-[#fdf9f3] rounded-xl px-8 py-3.5 text-sm font-bold hover:bg-[#1a1510] transition-colors"
        >
          Start a Caravan 🏕️
        </Link>
      </div>
    )
  }

  // Show pending state
  if (activeCaravan.status === 'pending') {
    return (
      <div className="min-h-screen bg-[#faf3e8] flex flex-col items-center justify-center px-6 text-center">
        <div className="text-6xl mb-6">🏕️</div>
        <h1 className="text-2xl font-bold text-[#2a2118] mb-2">{activeCaravan.name}</h1>
        <p className="text-sm text-[#7a6e60] mb-2">Waiting for your crew to confirm.</p>
        <p className="text-xs text-[#9a8870] mb-8 max-w-xs">
          The journey begins once everyone joins. Share your invite link!
        </p>
        <Link
          href={`/caravan/${activeCaravan.id}/map`}
          className="bg-[#2a2118] text-[#fdf9f3] rounded-xl px-8 py-3.5 text-sm font-bold hover:bg-[#1a1510] transition-colors mb-3"
        >
          View Journey Map 🗺️
        </Link>
        <Link href="/caravan/create" className="text-sm text-[#9a8870] underline">
          Start another Caravan
        </Link>
      </div>
    )
  }

  const today = new Date()
  const dayNumber = Math.max(1, Math.ceil(
    (today.getTime() - new Date(activeCaravan.starts_at).getTime()) / (1000 * 60 * 60 * 24)
  ))

  // Get today's prompt
  const { data: todayEntry } = await db
    .from('caravan_days')
    .select('*, prompt:prompts(*)')
    .eq('caravan_id', activeCaravan.id)
    .eq('day_number', dayNumber)
    .single()

  // Get today's posts
  const { data: todayPosts } = await db
    .from('posts')
    .select('user_id')
    .eq('caravan_id', activeCaravan.id)
    .eq('day_number', dayNumber)

  const postedUserIds = new Set((todayPosts ?? []).map((p: { user_id: string }) => p.user_id))
  const userHasPosted = postedUserIds.has(user.id)

  // Get crew
  const { data: crew } = await db
    .from('caravan_members')
    .select('user_id, profiles(username, avatar_index)')
    .eq('caravan_id', activeCaravan.id)
    .eq('status', 'confirmed')

  const crewFormatted = (crew ?? []).map((m: { user_id: string; profiles: { username: string; avatar_index: number } | null }) => ({
    userId: m.user_id,
    username: m.profiles?.username ?? '',
    avatarIndex: m.profiles?.avatar_index ?? 0,
  }))

  return (
    <div className="min-h-screen bg-[#faf3e8] pb-24">
      <div className="sticky top-0 z-10 bg-[#fdf9f3] border-b border-[#e0d8cc] px-5 py-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="font-bold text-[#2a2118] text-base leading-tight">{activeCaravan.name}</h1>
            <p className="text-xs text-[#9a8870]">{crewFormatted.length} travellers</p>
          </div>
          <span className="bg-[#2a2118] text-[#fdf9f3] text-xs font-semibold px-3 py-1.5 rounded-full">
            Day {dayNumber} of {activeCaravan.duration_days}
          </span>
        </div>
        <CrewStrip
          crew={crewFormatted}
          postedUserIds={postedUserIds}
          currentUserId={user.id}
          caravanId={activeCaravan.id}
          dayNumber={dayNumber}
        />
      </div>

      <div className="px-5 py-5 max-w-lg mx-auto space-y-5">
        {todayEntry && (
          <PromptCard
            prompt={todayEntry.prompt}
            hasPosted={userHasPosted}
            caravanId={activeCaravan.id}
            dayNumber={dayNumber}
            unlocksAt={todayEntry.unlocks_at}
          />
        )}

        <ProgressTrail
          durationDays={activeCaravan.duration_days}
          currentDay={dayNumber}
          caravanId={activeCaravan.id}
        />

        <Link
          href={`/caravan/${activeCaravan.id}/campfire?day=${dayNumber}`}
          className="block w-full bg-white border border-[#e0d8cc] rounded-xl p-4 flex items-center justify-between hover:bg-[#fdf9f3] transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔥</span>
            <div>
              <div className="text-sm font-semibold text-[#2a2118]">Today&apos;s campfire</div>
              <div className="text-xs text-[#9a8870]">
                {postedUserIds.size} of {crewFormatted.length} posted
              </div>
            </div>
          </div>
          <span className="text-[#9a8870] text-sm">→</span>
        </Link>

        <Link
          href={`/caravan/${activeCaravan.id}/map`}
          className="block w-full bg-white border border-[#e0d8cc] rounded-xl p-4 flex items-center justify-between hover:bg-[#fdf9f3] transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">🗺️</span>
            <div>
              <div className="text-sm font-semibold text-[#2a2118]">Journey map</div>
              <div className="text-xs text-[#9a8870]">
                {Math.round((dayNumber / activeCaravan.duration_days) * 100)}% of the way there
              </div>
            </div>
          </div>
          <span className="text-[#9a8870] text-sm">→</span>
        </Link>
      </div>

      <BottomNav active="home" />
    </div>
  )
}

function BottomNav({ active }: { active: string }) {
  const items = [
    { href: '/home', icon: '🏕️', label: 'Today', key: 'home' },
    { href: '#map', icon: '🗺️', label: 'Map', key: 'map' },
    { href: '#archive', icon: '📖', label: 'Archive', key: 'archive' },
    { href: '/profile', icon: '👤', label: 'Profile', key: 'profile' },
  ]
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#fdf9f3] border-t border-[#e0d8cc] flex justify-around py-3 pb-safe">
      {items.map(item => (
        <Link
          key={item.key}
          href={item.href}
          className={`flex flex-col items-center gap-1 px-4 py-1 transition-opacity ${
            active === item.key ? 'opacity-100' : 'opacity-40'
          }`}
        >
          <span className="text-xl">{item.icon}</span>
          <span className="text-[9px] font-semibold uppercase tracking-wider text-[#2a2118]">
            {item.label}
          </span>
        </Link>
      ))}
    </nav>
  )
}
