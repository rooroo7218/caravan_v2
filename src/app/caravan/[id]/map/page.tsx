import { createClient } from '@/lib/supabase/server'
import { db, caravans, caravanDays, posts, caravanMembers, profiles } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { JourneyMap } from '@/components/map/JourneyMap'

export default async function MapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: caravanId } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const caravan = await db.query.caravans.findFirst({
    where: eq(caravans.id, caravanId),
  })
  if (!caravan) redirect('/home')

  const today = new Date()
  const currentDay = Math.ceil(
    (today.getTime() - new Date(caravan.startsAt).getTime()) / (1000 * 60 * 60 * 24)
  )

  // Which days have any posts
  const postedDays = await db
    .selectDistinct({ dayNumber: posts.dayNumber })
    .from(posts)
    .where(eq(posts.caravanId, caravanId))

  const postedDaySet = new Set(postedDays.map(p => p.dayNumber))

  // Crew members for avatar cluster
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
        eq(caravanMembers.caravanId, caravanId),
        eq(caravanMembers.status, 'confirmed')
      )
    )

  // Who posted today
  const todayPosters = await db
    .select({ userId: posts.userId })
    .from(posts)
    .where(
      and(
        eq(posts.caravanId, caravanId),
        eq(posts.dayNumber, currentDay)
      )
    )

  const todayPosterIds = new Set(todayPosters.map(p => p.userId))

  return (
    <JourneyMap
      caravan={caravan}
      currentDay={currentDay}
      postedDaySet={postedDaySet}
      crew={crew}
      todayPosterIds={todayPosterIds}
    />
  )
}
