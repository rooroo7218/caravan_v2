'use client'

import { useState } from 'react'

interface CrewMember {
  userId: string
  username: string
  avatarIndex: number
}

interface CrewStripProps {
  crew: CrewMember[]
  postedUserIds: Set<string>
  currentUserId: string
  caravanId: string
  dayNumber: number
}

const AVATAR_EMOJIS = ['🧑', '👩', '👦', '👧', '🧔', '👱', '🧒', '🧓']

export function CrewStrip({ crew, postedUserIds, currentUserId, caravanId, dayNumber }: CrewStripProps) {
  const [nudgeSent, setNudgeSent] = useState<Set<string>>(new Set())

  async function handleNudge(targetId: string) {
    if (nudgeSent.has(targetId)) return
    await fetch('/api/nudge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caravanId, targetId, dayNumber }),
    })
    setNudgeSent(prev => new Set([...prev, targetId]))
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-1 scrollbar-none">
      {crew.map(member => {
        const hasPosted = postedUserIds.has(member.userId)
        const isMe = member.userId === currentUserId
        const canNudge = !isMe && !hasPosted && !nudgeSent.has(member.userId)

        return (
          <button
            key={member.userId}
            onClick={() => canNudge ? handleNudge(member.userId) : undefined}
            title={canNudge ? `Nudge ${member.username}` : undefined}
            className="flex flex-col items-center gap-1 flex-shrink-0 group"
          >
            <div className="relative">
              <div
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center text-xl
                  border-2 transition-all
                  ${hasPosted ? 'border-[#7ab87a] bg-[#f0faf0]' :
                    isMe ? 'border-[#c8762a] bg-[#fdf3e3]' :
                    'border-[#c0b8a8] bg-[#f5f0e8]'
                  }
                `}
              >
                {AVATAR_EMOJIS[member.avatarIndex]}
              </div>
              {hasPosted && (
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-[#7ab87a] rounded-full flex items-center justify-center text-[9px]">
                  ✓
                </span>
              )}
              {nudgeSent.has(member.userId) && (
                <span className="absolute -top-0.5 -right-0.5 text-xs">👋</span>
              )}
            </div>
            <span className={`text-[9px] font-medium max-w-[42px] truncate ${
              hasPosted ? 'text-[#7ab87a]' :
              isMe ? 'text-[#c8762a]' :
              'text-[#9a8870]'
            }`}>
              {isMe ? 'You' : member.username}
            </span>
          </button>
        )
      })}
    </div>
  )
}
