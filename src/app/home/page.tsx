import { createClient } from '@/lib/supabase/server'
import { db, caravans, caravanMembers, caravanDays, prompts, posts, profiles } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { CrewStrip } from '@/components/caravan/CrewStrip'
import { PromptCard } from '@/components/caravan/PromptCard'
import { ProgressTrail } from '@/components/caravan/ProgressTrail'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Get user's active caravans
  const memberships = await db
    .select({ caravanId: caravanMembers.caravanId })
    .from(caravanMembers)
    .where(
      and(
        eq(caravanMembers.userId, user.id),
        eq(caravanMembers.status, 'confirmed')
      )
    )

  const activeCaravan = memberships.length > 0
    ? await db.query.caravans.findFirst({
        where: and(
          eq(caravans.id, memberships[0].caravanId),
          eq(caravans.status, 'active')
        ),
      })
    : null

  // No active caravan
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

  // Get today's day number
  const today = new Date()
  const dayNumber = Math.ceil(
    (today.getTime() - new Date(activeCaravan.startsAt).getTime()) / (1000 * 60 * 60 * 24)
  )

  // Get today's prompt
  const todayEntry = await db.query.caravanDays.findFirst({
    where: and(
      eq(caravanDays.caravanId, activeCaravan.id),
      eq(caravanDays.dayNumber, dayNumber)
    ),
    with: { prompt: true },
  })

  // Get today's posts
  const todayPosts = await db
    .select({ userId: posts.userId })
    .from(posts)
    .where(
      and(
        eq(posts.caravanId, activeCaravan.id),
        eq(posts.dayNumber, dayNumber)
      )
    )

  const postedUserIds = new Set(todayPosts.map(p => p.userId))
  const userHasPosted = postedUserIds.has(user.id)

  // Get all crew members with profiles
  const crew = await db
    .select({
      userId: caravanMembers.userId,
      username: profiles.username,
      avatarIndex: profiles.avatarIndex,
    })
    .from(caravanMembers)
    .innerJoin(profiles, eq(caravanMembers.userId, profiles.id))
    .where(
      and(
        eq(caravanMembers.caravanId, activeCaravan.id),
        eq(caravanMembers.status, 'confirmed')
      )
    )

  return (
    <div className="min-h-screen bg-[#faf3e8] pb-24">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#fdf9f3] border-b border-[#e0d8cc] px-5 py-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="font-bold text-[#2a2118] text-base leading-tight">{activeCaravan.name}</h1>
            <p className="text-xs text-[#9a8870]">{crew.length} travellers</p>
          </div>
          <span className="bg-[#2a2118] text-[#fdf9f3] text-xs font-semibold px-3 py-1.5 rounded-full">
            Day {dayNumber} of {activeCaravan.durationDays}
          </span>
        </div>

        {/* Crew strip */}
        <CrewStrip
          crew={crew}
          postedUserIds={postedUserIds}
          currentUserId={user.id}
          caravanId={activeCaravan.id}
          dayNumber={dayNumber}
        />
      </div>

      <div className="px-5 py-5 max-w-lg mx-auto space-y-5">
        {/* Today's prompt card */}
        {todayEntry && (
          <PromptCard
            prompt={todayEntry.prompt}
            hasPosted={userHasPosted}
            caravanId={activeCaravan.id}
            dayNumber={dayNumber}
            unlocksAt={todayEntry.unlocksAt}
          />
        )}

        {/* Progress trail */}
        <ProgressTrail
          durationDays={activeCaravan.durationDays}
          currentDay={dayNumber}
          caravanId={activeCaravan.id}
        />

        {/* View campfire feed */}
        <Link
          href={`/caravan/${activeCaravan.id}/campfire?day=${dayNumber}`}
          className="block w-full bg-white border border-[#e0d8cc] rounded-xl p-4 flex items-center justify-between hover:bg-[#fdf9f3] transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔥</span>
            <div>
              <div className="text-sm font-semibold text-[#2a2118]">Today&apos;s campfire</div>
              <div className="text-xs text-[#9a8870]">
                {postedUserIds.size} of {crew.length} posted
              </div>
            </div>
          </div>
          <span className="text-[#9a8870] text-sm">→</span>
        </Link>

        {/* Map link */}
        <Link
          href={`/caravan/${activeCaravan.id}/map`}
          className="block w-full bg-white border border-[#e0d8cc] rounded-xl p-4 flex items-center justify-between hover:bg-[#fdf9f3] transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">🗺️</span>
            <div>
              <div className="text-sm font-semibold text-[#2a2118]">Journey map</div>
              <div className="text-xs text-[#9a8870]">
                {Math.round((dayNumber / activeCaravan.durationDays) * 100)}% of the way there
              </div>
            </div>
          </div>
          <span className="text-[#9a8870] text-sm">→</span>
        </Link>
      </div>

      {/* Bottom nav */}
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
