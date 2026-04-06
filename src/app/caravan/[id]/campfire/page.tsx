import { createClient } from '@/lib/supabase/server'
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

  const { data: caravan } = await supabase
    .from('caravans')
    .select('*')
    .eq('id', caravanId)
    .single()
  if (!caravan) redirect('/home')

  const today = new Date()
  const currentDay = Math.ceil(
    (today.getTime() - new Date(caravan.starts_at).getTime()) / (1000 * 60 * 60 * 24)
  )
  const viewDay = Number(day ?? currentDay)

  // Get prompt for this day
  const { data: dayEntry } = await supabase
    .from('caravan_days')
    .select('*, prompt:prompts(*)')
    .eq('caravan_id', caravanId)
    .eq('day_number', viewDay)
    .single()

  // Get all posts for this day with author profiles
  const { data: dayPosts } = await supabase
    .from('posts')
    .select('id, user_id, photo_url, caption, city, created_at, editable_until, profiles(username, avatar_index)')
    .eq('caravan_id', caravanId)
    .eq('day_number', viewDay)
    .order('created_at')

  const formattedPosts = (dayPosts ?? []).map((p: {
    id: string
    user_id: string
    photo_url: string
    caption: string | null
    city: string | null
    created_at: string
    editable_until: string
    profiles: { username: string; avatar_index: number } | null
  }) => ({
    id: p.id,
    userId: p.user_id,
    photoUrl: p.photo_url,
    caption: p.caption,
    city: p.city,
    createdAt: p.created_at,
    editableUntil: p.editable_until,
    username: p.profiles?.username ?? '',
    avatarIndex: p.profiles?.avatar_index ?? 0,
  }))

  // Get reactions for all posts
  const postIds = formattedPosts.map(p => p.id)
  const { data: allReactions } = postIds.length > 0
    ? await supabase.from('reactions').select('*').in('post_id', postIds)
    : { data: [] }

  const formattedReactions = (allReactions ?? []).map((r: {
    id: string
    post_id: string
    user_id: string
    type: string
    created_at: string
  }) => ({
    id: r.id,
    postId: r.post_id,
    userId: r.user_id,
    type: r.type,
    createdAt: r.created_at,
  }))

  return (
    <CampfireFeed
      caravan={caravan}
      posts={formattedPosts}
      reactions={formattedReactions}
      currentUserId={user.id}
      viewDay={viewDay}
      currentDay={currentDay}
      prompt={dayEntry?.prompt ?? null}
      showCelebration={posted === '1' && viewDay === currentDay}
    />
  )
}
