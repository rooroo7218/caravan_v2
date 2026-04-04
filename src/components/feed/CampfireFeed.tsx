'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { REACTIONS } from '@/lib/constants'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Caravan, Prompt } from '@/lib/db/schema'

const AVATAR_EMOJIS = ['🧑', '👩', '👦', '👧', '🧔', '👱', '🧒', '🧓']

interface PostData {
  id: string
  userId: string
  photoUrl: string
  caption: string | null
  city: string | null
  createdAt: Date
  editableUntil: Date
  username: string
  avatarIndex: number
}

interface ReactionData {
  id: string
  postId: string
  userId: string
  type: string
}

interface CampfireFeedProps {
  caravan: Caravan
  posts: PostData[]
  reactions: ReactionData[]
  currentUserId: string
  viewDay: number
  currentDay: number
  prompt: Prompt | null
  showCelebration: boolean
}

export function CampfireFeed({
  caravan,
  posts: initialPosts,
  reactions: initialReactions,
  currentUserId,
  viewDay,
  currentDay,
  prompt,
  showCelebration,
}: CampfireFeedProps) {
  const supabase = createClient()
  const router = useRouter()

  const [posts, setPosts] = useState(initialPosts)
  const [reactions, setReactions] = useState(initialReactions)
  const [celebrating, setCelebrating] = useState(showCelebration)
  const [pendingReactions, setPendingReactions] = useState<Set<string>>(new Set())

  // Celebration animation auto-dismiss
  useEffect(() => {
    if (celebrating) {
      const t = setTimeout(() => setCelebrating(false), 3000)
      return () => clearTimeout(t)
    }
  }, [celebrating])

  // Subscribe to new posts via Supabase Realtime
  useEffect(() => {
    if (viewDay !== currentDay) return // only live-update today's feed

    const channel = supabase
      .channel(`campfire:${caravan.id}:day:${viewDay}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'posts',
          filter: `caravan_id=eq.${caravan.id}`,
        },
        () => {
          // Refresh the page to get the new post with joined profile data
          router.refresh()
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'reactions',
        },
        (payload) => {
          setReactions(prev => [...prev, payload.new as ReactionData])
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'reactions',
        },
        (payload) => {
          setReactions(prev => prev.filter(r => r.id !== payload.old.id))
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [supabase, caravan.id, viewDay, currentDay, router])

  async function toggleReaction(postId: string, type: keyof typeof REACTIONS) {
    const key = `${postId}:${type}`
    if (pendingReactions.has(key)) return

    setPendingReactions(prev => new Set([...prev, key]))

    const existing = reactions.find(
      r => r.postId === postId && r.userId === currentUserId && r.type === type
    )

    if (existing) {
      // Optimistic remove
      setReactions(prev => prev.filter(r => r.id !== existing.id))
      await fetch(`/api/reactions/${existing.id}`, { method: 'DELETE' })
    } else {
      // Optimistic add
      const temp = { id: `temp-${Date.now()}`, postId, userId: currentUserId, type }
      setReactions(prev => [...prev, temp])
      const res = await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, type }),
      })
      const data = await res.json()
      // Replace temp with real
      setReactions(prev => prev.map(r => r.id === temp.id ? { ...temp, id: data.id } : r))
    }

    setPendingReactions(prev => { const s = new Set(prev); s.delete(key); return s })
  }

  const isToday = viewDay === currentDay

  return (
    <div className="min-h-screen bg-[#faf3e8] pb-10">
      {/* Celebration overlay */}
      {celebrating && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl animate-bounce">🔥</div>
            <p className="text-lg font-bold text-[#2a2118] mt-3 bg-[#fdf9f3] px-6 py-3 rounded-full shadow-lg">
              Stop posted!
            </p>
          </div>
          {/* Firefly particles — CSS only for MVP */}
          <div className="absolute inset-0 overflow-hidden">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="absolute w-2 h-2 bg-[#f0c050] rounded-full animate-ping opacity-70"
                style={{
                  left: `${15 + i * 10}%`,
                  top: `${20 + (i % 3) * 20}%`,
                  animationDelay: `${i * 0.2}s`,
                  animationDuration: '1.5s',
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#fdf9f3] border-b border-[#e0d8cc] px-5 py-4">
        <div className="flex items-center gap-3 mb-1">
          <Link href="/home" className="text-[#7a6e60] text-sm">← Home</Link>
          <div className="flex items-center gap-2">
            <span className="text-xl">🔥</span>
            <h1 className="font-bold text-[#2a2118] text-base">
              {isToday ? "Today's campfire" : `Day ${viewDay}`}
            </h1>
          </div>
        </div>
        {prompt && (
          <p className="text-xs text-[#7a6e60] leading-relaxed">
            &ldquo;{prompt.body}&rdquo;
          </p>
        )}
      </div>

      {/* Day navigation */}
      <div className="flex gap-2 px-5 py-3 overflow-x-auto scrollbar-none">
        {Array.from({ length: currentDay }).map((_, i) => {
          const day = i + 1
          return (
            <Link
              key={day}
              href={`/caravan/${caravan.id}/campfire?day=${day}`}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                viewDay === day
                  ? 'bg-[#2a2118] text-[#fdf9f3]'
                  : 'bg-white border border-[#e0d8cc] text-[#7a6e60] hover:border-[#c8b89a]'
              }`}
            >
              {day === currentDay ? 'Today' : `Day ${day}`}
            </Link>
          )
        })}
      </div>

      {/* Posts */}
      <div className="space-y-0">
        {posts.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-4xl mb-3">🌿</div>
            <p className="text-sm text-[#7a6e60]">
              {isToday ? 'No posts yet today. Be the first.' : 'Nobody posted that day.'}
            </p>
          </div>
        ) : (
          posts.map(post => {
            const postReactions = reactions.filter(r => r.postId === post.id)
            const myReactions = new Set(
              postReactions.filter(r => r.userId === currentUserId).map(r => r.type)
            )
            const canEdit = new Date() <= new Date(post.editableUntil) && post.userId === currentUserId

            return (
              <article key={post.id} className="border-b border-[#e8e0d4] bg-white">
                {/* Post header */}
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="w-9 h-9 rounded-full bg-[#f5f0e8] flex items-center justify-center text-lg border border-[#e0d8cc]">
                    {AVATAR_EMOJIS[post.avatarIndex]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-[#2a2118]">{post.username}</div>
                    {post.city && (
                      <div className="text-xs text-[#9a8870]">📍 {post.city}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#b0a090]">
                      {formatTimeAgo(new Date(post.createdAt))}
                    </span>
                    {canEdit && (
                      <Link
                        href={`/caravan/${caravan.id}/post/${post.id}/edit`}
                        className="text-xs text-[#c8762a] font-medium"
                      >
                        Edit
                      </Link>
                    )}
                  </div>
                </div>

                {/* Photo */}
                <div className="relative aspect-[4/3] bg-[#e8ddd0]">
                  <Image
                    src={post.photoUrl}
                    alt={post.caption ?? `${post.username}'s stop`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 500px"
                  />
                  {/* Reaction stickers on photo */}
                  {postReactions.length > 0 && (
                    <div className="absolute bottom-3 right-3 flex -space-x-1">
                      {Array.from(new Set(postReactions.map(r => r.type))).slice(0, 4).map(type => (
                        <div
                          key={type}
                          className="w-7 h-7 bg-white/90 rounded-full flex items-center justify-center text-sm border border-white shadow-sm"
                        >
                          {REACTIONS[type as keyof typeof REACTIONS]?.emoji}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Caption */}
                {post.caption && (
                  <p className="px-4 pt-3 pb-1 text-sm text-[#3a2e22] leading-relaxed">
                    {post.caption}
                  </p>
                )}

                {/* Reaction bar */}
                <div className="px-4 py-3 flex gap-1 flex-wrap">
                  {(Object.keys(REACTIONS) as Array<keyof typeof REACTIONS>).map(type => {
                    const reactionDef = REACTIONS[type]
                    const isActive = myReactions.has(type)
                    return (
                      <button
                        key={type}
                        onClick={() => toggleReaction(post.id, type)}
                        title={reactionDef.description}
                        className={`
                          flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all
                          ${isActive
                            ? 'bg-[#fdf3e3] border border-[#c8762a] text-[#c8762a]'
                            : 'bg-[#f5f0e8] border border-[#e0d8cc] text-[#7a6e60] hover:border-[#c8b89a]'
                          }
                        `}
                      >
                        <span>{reactionDef.emoji}</span>
                        <span>{reactionDef.label}</span>
                      </button>
                    )
                  })}
                </div>
              </article>
            )
          })
        )}
      </div>
    </div>
  )
}

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}
