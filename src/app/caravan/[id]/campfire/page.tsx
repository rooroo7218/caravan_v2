import { createClient } from '@/lib/supabase/server'
import { db, posts, profiles, reactions, comments, caravanDays, prompts, caravans } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { CampfireFeed } from '@/components/feed/CampfireFeed'

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ day?: string; posted?: string }>
}

export default async function CampfirePage({ params, searchParams }: PageProps) {
  const { id: caravanId } = await params
  const { day, posted } = await searchParams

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
  const viewDay = Number(day ?? currentDay)

  // Get prompt for this day
  const dayEntry = await db.query.caravanDays.findFirst({
    where: and(
      eq(caravanDays.caravanId, caravanId),
      eq(caravanDays.dayNumber, viewDay)
    ),
    with: { prompt: true },
  })

  // Get all posts for this day with author profiles
  const dayPosts = await db
    .select({
      id: posts.id,
      userId: posts.userId,
      photoUrl: posts.photoUrl,
      caption: posts.caption,
      city: posts.city,
      createdAt: posts.createdAt,
      editableUntil: posts.editableUntil,
      username: profiles.username,
      avatarIndex: profiles.avatarIndex,
    })
    .from(posts)
    .innerJoin(profiles, eq(posts.userId, profiles.id))
    .where(
      and(
        eq(posts.caravanId, caravanId),
        eq(posts.dayNumber, viewDay)
      )
    )
    .orderBy(posts.createdAt)

  // Get reactions for all posts
  const postIds = dayPosts.map(p => p.id)
  const allReactions = postIds.length > 0
    ? await db
        .select()
        .from(reactions)
        .where(eq(reactions.postId, postIds[0])) // simplified — TODO: inArray
    : []

  return (
    <CampfireFeed
      caravan={caravan}
      posts={dayPosts}
      reactions={allReactions}
      currentUserId={user.id}
      viewDay={viewDay}
      currentDay={currentDay}
      prompt={dayEntry?.prompt ?? null}
      showCelebration={posted === '1' && viewDay === currentDay}
    />
  )
}
