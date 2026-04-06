import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { JourneyMap } from '@/components/map/JourneyMap'

export default async function MapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: caravanId } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = createAdminClient()

  const { data: raw } = await db
    .from('caravans')
    .select('*')
    .eq('id', caravanId)
    .single()
  if (!raw) redirect('/home')

  const caravan = {
    id: raw.id,
    name: raw.name,
    theme: raw.theme,
    durationDays: raw.duration_days,
    status: raw.status,
    creatorId: raw.creator_id,
    startsAt: raw.starts_at,
    endsAt: raw.ends_at,
    archiveGeneratedAt: raw.archive_generated_at,
    createdAt: raw.created_at,
  }

  const today = new Date()
  const currentDay = Math.max(1, Math.ceil(
    (today.getTime() - new Date(caravan.startsAt).getTime()) / (1000 * 60 * 60 * 24)
  ))

  const { data: postedDays } = await db
    .from('posts')
    .select('day_number')
    .eq('caravan_id', caravanId)

  const postedDaySet = new Set((postedDays ?? []).map((p: { day_number: number }) => p.day_number))

  const { data: crew } = await db
    .from('caravan_members')
    .select('user_id, profiles(username, avatar_index)')
    .eq('caravan_id', caravanId)
    .eq('status', 'confirmed')

  const crewFormatted = (crew ?? []).map((m: { user_id: string; profiles: { username: string; avatar_index: number } | null }) => ({
    userId: m.user_id,
    username: m.profiles?.username ?? '',
    avatarIndex: m.profiles?.avatar_index ?? 0,
  }))

  const { data: todayPosters } = await db
    .from('posts')
    .select('user_id')
    .eq('caravan_id', caravanId)
    .eq('day_number', currentDay)

  const todayPosterIds = new Set((todayPosters ?? []).map((p: { user_id: string }) => p.user_id))

  return (
    <JourneyMap
      caravan={caravan}
      currentDay={currentDay}
      postedDaySet={postedDaySet}
      crew={crewFormatted}
      todayPosterIds={todayPosterIds}
    />
  )
}
