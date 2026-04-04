import { db, caravans, caravanMembers, profiles, posts, reactions, caravanDays, prompts, archives } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { THEMES, REACTIONS } from '@/lib/constants'
import Image from 'next/image'
import Link from 'next/link'
import { ShareArchiveButton } from '@/components/archive/ShareArchiveButton'
import { format } from 'date-fns'

const AVATAR_EMOJIS = ['🧑', '👩', '👦', '👧', '🧔', '👱', '🧒', '🧓']

export default async function ArchivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: archiveId } = await params

  const archive = await db.query.archives.findFirst({
    where: eq(archives.id, archiveId),
  })
  if (!archive) notFound()

  const caravan = await db.query.caravans.findFirst({
    where: eq(caravans.id, archive.caravanId),
  })
  if (!caravan) notFound()

  if (!archive.isPublic) {
    // TODO: check auth for private archives
  }

  const theme = THEMES[caravan.theme as keyof typeof THEMES] ?? THEMES.open_road

  // Get all crew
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
        eq(caravanMembers.caravanId, caravan.id),
        eq(caravanMembers.status, 'confirmed')
      )
    )

  // Get all days with prompts and posts
  const days = await db
    .select({
      dayNumber: caravanDays.dayNumber,
      promptTitle: prompts.title,
      promptBody: prompts.body,
    })
    .from(caravanDays)
    .innerJoin(prompts, eq(caravanDays.promptId, prompts.id))
    .where(eq(caravanDays.caravanId, caravan.id))
    .orderBy(caravanDays.dayNumber)

  // Get all posts with authors and reactions
  const allPosts = await db
    .select({
      id: posts.id,
      dayNumber: posts.dayNumber,
      userId: posts.userId,
      photoUrl: posts.photoUrl,
      caption: posts.caption,
      city: posts.city,
      createdAt: posts.createdAt,
      username: profiles.username,
      avatarIndex: profiles.avatarIndex,
    })
    .from(posts)
    .innerJoin(profiles, eq(posts.userId, profiles.id))
    .where(eq(posts.caravanId, caravan.id))
    .orderBy(posts.createdAt)

  const allReactions = await db
    .select()
    .from(reactions)
    .where(eq(reactions.postId, allPosts[0]?.id ?? '')) // simplified

  const postsByDay = days.reduce((acc, day) => {
    acc[day.dayNumber] = allPosts.filter(p => p.dayNumber === day.dayNumber)
    return acc
  }, {} as Record<number, typeof allPosts>)

  // Post counts per user for crew roll call
  const postCounts = crew.reduce((acc, member) => {
    acc[member.userId] = allPosts.filter(p => p.userId === member.userId).length
    return acc
  }, {} as Record<string, number>)

  const citiesByUser = allPosts.reduce((acc, post) => {
    if (post.city && !acc[post.userId]) acc[post.userId] = post.city
    return acc
  }, {} as Record<string, string>)

  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/archive/${archiveId}`

  return (
    <div className="min-h-screen pb-16" style={{ backgroundColor: theme.palette.bg }}>
      {/* Hero header */}
      <div
        className="px-6 pt-10 pb-8 text-center relative overflow-hidden"
        style={{ backgroundColor: theme.palette.primary }}
      >
        {/* Decorative pixel art pattern — simplified */}
        <div className="absolute inset-0 opacity-10 text-6xl flex flex-wrap gap-8 p-4 pointer-events-none overflow-hidden">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="select-none">🏕️</span>
          ))}
        </div>

        <div className="relative z-10">
          <div className="text-4xl mb-3">🏕️</div>
          <h1 className="text-2xl font-bold text-white mb-1">{caravan.name}</h1>
          <p className="text-white/80 text-sm">
            {format(new Date(caravan.startsAt), 'MMM d')} – {format(new Date(caravan.endsAt), 'MMM d, yyyy')}
          </p>
          <p className="text-white/70 text-xs mt-1">
            {theme.label} · {caravan.durationDays} days · {crew.length} travellers
          </p>

          {/* Crew avatars */}
          <div className="flex justify-center gap-2 mt-4">
            {crew.map(member => (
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

      {/* Day-by-day spreads */}
      <div className="max-w-lg mx-auto px-4 py-6 space-y-8">
        {days.map(day => {
          const dayPosts = postsByDay[day.dayNumber] ?? []
          if (dayPosts.length === 0) return null

          return (
            <section key={day.dayNumber}>
              {/* Day header */}
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                  style={{ backgroundColor: theme.palette.primary }}
                >
                  {day.dayNumber}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#2a2118]">{day.promptTitle}</h2>
                  <p className="text-xs text-[#7a6e60] italic">&ldquo;{day.promptBody}&rdquo;</p>
                </div>
              </div>

              {/* Photo grid — overlapping polaroid style */}
              <div className="grid grid-cols-2 gap-3">
                {dayPosts.map((post, i) => {
                  const postReactions = allReactions.filter(r => r.postId === post.id)
                  return (
                    <div
                      key={post.id}
                      className="bg-white rounded-lg overflow-hidden shadow-sm"
                      style={{
                        transform: `rotate(${(i % 2 === 0 ? -1 : 1) * (1 + Math.random() * 1.5)}deg)`,
                        transition: 'transform 0.2s',
                      }}
                    >
                      <div className="relative aspect-square">
                        <Image
                          src={post.photoUrl}
                          alt={post.caption ?? `${post.username}'s stop`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 50vw, 250px"
                        />
                        {/* Reaction stickers */}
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
                      {/* Polaroid caption area */}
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

        {/* Crew roll call */}
        <section className="bg-white rounded-xl border border-[#e0d8cc] p-5">
          <h2 className="text-sm font-bold text-[#2a2118] mb-4">The crew</h2>
          <div className="space-y-3">
            {crew.map(member => (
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

        {/* Journey complete badge */}
        <div
          className="rounded-xl p-5 text-center"
          style={{ backgroundColor: theme.palette.primary }}
        >
          <div className="text-4xl mb-2">🏕️</div>
          <div className="text-white font-bold text-lg">{theme.label}</div>
          <div className="text-white/80 text-sm mt-1">Journey complete</div>
          <div className="text-white/60 text-xs mt-0.5">{caravan.name} · {caravan.durationDays} days</div>
        </div>

        {/* Share */}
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
