import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { THEMES, REACTIONS } from '@/lib/constants'
import Image from 'next/image'
import Link from 'next/link'
import { ShareArchiveButton } from '@/components/archive/ShareArchiveButton'
import { format } from 'date-fns'

const AVATAR_EMOJIS = ['🧑', '👩', '👦', '👧', '🧔', '👱', '🧒', '🧓']

export default async function ArchivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: archiveId } = await params

  // Archive pages are public — use anon client (no auth needed)
  const supabase = await createClient()

  const { data: archive } = await supabase
    .from('archives')
    .select('*')
    .eq('id', archiveId)
    .single()
  if (!archive) notFound()

  const { data: caravan } = await supabase
    .from('caravans')
    .select('*')
    .eq('id', archive.caravan_id)
    .single()
  if (!caravan) notFound()

  const theme = THEMES[caravan.theme as keyof typeof THEMES] ?? THEMES.open_road

  const { data: crew } = await supabase
    .from('caravan_members')
    .select('user_id, profiles(username, avatar_index)')
    .eq('caravan_id', caravan.id)
    .eq('status', 'confirmed')

  const crewFormatted = (crew ?? []).map((m: { user_id: string; profiles: { username: string; avatar_index: number } | null }) => ({
    userId: m.user_id,
    username: m.profiles?.username ?? '',
    avatarIndex: m.profiles?.avatar_index ?? 0,
  }))

  const { data: days } = await supabase
    .from('caravan_days')
    .select('day_number, prompts(title, body)')
    .eq('caravan_id', caravan.id)
    .order('day_number')

  const { data: allPostsRaw } = await supabase
    .from('posts')
    .select('id, day_number, user_id, photo_url, caption, city, created_at, profiles(username, avatar_index)')
    .eq('caravan_id', caravan.id)
    .order('created_at')

  const allPosts = (allPostsRaw ?? []).map((p: {
    id: string
    day_number: number
    user_id: string
    photo_url: string
    caption: string | null
    city: string | null
    created_at: string
    profiles: { username: string; avatar_index: number } | null
  }) => ({
    id: p.id,
    dayNumber: p.day_number,
    userId: p.user_id,
    photoUrl: p.photo_url,
    caption: p.caption,
    city: p.city,
    createdAt: p.created_at,
    username: p.profiles?.username ?? '',
    avatarIndex: p.profiles?.avatar_index ?? 0,
  }))

  const postIds = allPosts.map(p => p.id)
  const { data: allReactionsRaw } = postIds.length > 0
    ? await supabase.from('reactions').select('*').in('post_id', postIds)
    : { data: [] }

  const allReactions = (allReactionsRaw ?? []) as { id: string; post_id: string; user_id: string; type: string }[]

  const postsByDay = (days ?? []).reduce((acc: Record<number, typeof allPosts>, day: { day_number: number }) => {
    acc[day.day_number] = allPosts.filter(p => p.dayNumber === day.day_number)
    return acc
  }, {})

  const postCounts = crewFormatted.reduce((acc: Record<string, number>, member) => {
    acc[member.userId] = allPosts.filter(p => p.userId === member.userId).length
    return acc
  }, {})

  const citiesByUser = allPosts.reduce((acc: Record<string, string>, post) => {
    if (post.city && !acc[post.userId]) acc[post.userId] = post.city
    return acc
  }, {})

  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/archive/${archiveId}`

  return (
    <div className="min-h-screen pb-16" style={{ backgroundColor: theme.palette.bg }}>
      <div
        className="px-6 pt-10 pb-8 text-center relative overflow-hidden"
        style={{ backgroundColor: theme.palette.primary }}
      >
        <div className="absolute inset-0 opacity-10 text-6xl flex flex-wrap gap-8 p-4 pointer-events-none overflow-hidden">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="select-none">🏕️</span>
          ))}
        </div>

        <div className="relative z-10">
          <div className="text-4xl mb-3">🏕️</div>
          <h1 className="text-2xl font-bold text-white mb-1">{caravan.name}</h1>
          <p className="text-white/80 text-sm">
            {format(new Date(caravan.starts_at), 'MMM d')} – {format(new Date(caravan.ends_at), 'MMM d, yyyy')}
          </p>
          <p className="text-white/70 text-xs mt-1">
            {theme.label} · {caravan.duration_days} days · {crewFormatted.length} travellers
          </p>

          <div className="flex justify-center gap-2 mt-4">
            {crewFormatted.map(member => (
              <div key={member.userId} className="flex flex-col items-center gap-1">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-xl">
                  {AVATAR_EMOJIS[member.avatarIndex]}
                </div>
                <span className="text-white/80 text-[9px] font-medium">{member.username}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-8">
        {(days ?? []).map((day: { day_number: number; prompts: { title: string; body: string } | null }) => {
          const dayPosts = postsByDay[day.day_number] ?? []
          if (dayPosts.length === 0) return null

          return (
            <section key={day.day_number}>
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                  style={{ backgroundColor: theme.palette.primary }}
                >
                  {day.day_number}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#2a2118]">{day.prompts?.title}</h2>
                  <p className="text-xs text-[#7a6e60] italic">&ldquo;{day.prompts?.body}&rdquo;</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {dayPosts.map((post, i) => {
                  const postReactions = allReactions.filter(r => r.post_id === post.id)
                  return (
                    <div
                      key={post.id}
                      className="bg-white rounded-lg overflow-hidden shadow-sm"
                      style={{ transform: `rotate(${(i % 2 === 0 ? -1 : 1) * (1 + (i * 0.3) % 1.5)}deg)` }}
                    >
                      <div className="relative aspect-square">
                        <Image
                          src={post.photoUrl}
                          alt={post.caption ?? `${post.username}'s stop`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 50vw, 250px"
                        />
                        {postReactions.length > 0 && (
                          <div className="absolute bottom-1 right-1 flex -space-x-1">
                            {Array.from(new Set(postReactions.map(r => r.type))).slice(0, 3).map(type => (
                              <span key={type} className="text-sm drop-shadow">
                                {REACTIONS[type as keyof typeof REACTIONS]?.emoji}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="p-2">
                        <div className="flex items-center gap-1 mb-1">
                          <span className="text-sm">{AVATAR_EMOJIS[post.avatarIndex]}</span>
                          <span className="text-[10px] font-semibold text-[#5a4e42]">{post.username}</span>
                          {post.city && (
                            <span className="text-[10px] text-[#9a8870] ml-auto">📍 {post.city}</span>
                          )}
                        </div>
                        {post.caption && (
                          <p className="text-[10px] text-[#7a6e60] leading-tight line-clamp-2">{post.caption}</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}

        <section className="bg-white rounded-xl border border-[#e0d8cc] p-5">
          <h2 className="text-sm font-bold text-[#2a2118] mb-4">The crew</h2>
          <div className="space-y-3">
            {crewFormatted.map(member => (
              <div key={member.userId} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#f5f0e8] flex items-center justify-center text-lg">
                  {AVATAR_EMOJIS[member.avatarIndex]}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[#2a2118]">{member.username}</div>
                  {citiesByUser[member.userId] && (
                    <div className="text-xs text-[#9a8870]">📍 {citiesByUser[member.userId]}</div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold" style={{ color: theme.palette.primary }}>
                    {postCounts[member.userId] ?? 0}
                  </div>
                  <div className="text-xs text-[#9a8870]">stops</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div
          className="rounded-xl p-5 text-center"
          style={{ backgroundColor: theme.palette.primary }}
        >
          <div className="text-4xl mb-2">🏕️</div>
          <div className="text-white font-bold text-lg">{theme.label}</div>
          <div className="text-white/80 text-sm mt-1">Journey complete</div>
          <div className="text-white/60 text-xs mt-0.5">{caravan.name} · {caravan.duration_days} days</div>
        </div>

        <div className="space-y-3">
          <ShareArchiveButton shareUrl={shareUrl} caravanName={caravan.name} />
          <p className="text-xs text-center text-[#9a8870]">
            This archive is permanent. Anyone with the link can view it.
          </p>
          <div className="text-center">
            <Link
              href="/caravan/create"
              className="inline-block text-sm font-semibold px-6 py-3 rounded-xl text-white transition-colors"
              style={{ backgroundColor: theme.palette.primary }}
            >
              Start a new Caravan 🏕️
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
