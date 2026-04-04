'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { THEMES } from '@/lib/constants'
import type { Caravan } from '@/lib/db/schema'

const AVATAR_EMOJIS = ['🧑', '👩', '👦', '👧', '🧔', '👱', '🧒', '🧓']

interface CrewMember {
  userId: string
  username: string
  avatarIndex: number
}

interface JourneyMapProps {
  caravan: Caravan
  currentDay: number
  postedDaySet: Set<number>
  crew: CrewMember[]
  todayPosterIds: Set<string>
}

// Waypoint positions on the map — winding path layout
// Positions as percentage [x, y] within a 400x600 canvas
const WAYPOINT_POSITIONS: Record<number, [number, number]> = {
  1: [20, 80],
  2: [45, 72],
  3: [65, 60],
  4: [80, 45],
  5: [70, 30],
  6: [50, 20],
  7: [30, 15],
  8: [18, 28],
  9: [35, 40],
  10: [55, 50],
}

export function JourneyMap({ caravan, currentDay, postedDaySet, crew, todayPosterIds }: JourneyMapProps) {
  const router = useRouter()
  const theme = THEMES[caravan.theme as keyof typeof THEMES] ?? THEMES.open_road
  const durationDays = caravan.durationDays

  return (
    <div className="min-h-screen pb-10" style={{ backgroundColor: theme.palette.bg }}>
      {/* Header */}
      <div
        className="sticky top-0 z-10 border-b px-5 py-4 flex items-center gap-3"
        style={{ backgroundColor: theme.palette.bg, borderColor: `${theme.palette.primary}33` }}
      >
        <Link href="/home" className="text-sm" style={{ color: theme.palette.primary }}>
          ← Home
        </Link>
        <div className="flex-1">
          <h1 className="font-bold text-[#2a2118] text-base">{caravan.name}</h1>
          <p className="text-xs text-[#7a6e60]">
            Day {currentDay} of {durationDays} · {Math.round((currentDay / durationDays) * 100)}% of the way there
          </p>
        </div>
      </div>

      {/* Map canvas */}
      <div className="relative w-full max-w-sm mx-auto mt-4 px-4">
        <svg
          viewBox="0 0 400 500"
          className="w-full"
          style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.08))' }}
        >
          {/* Map background — theme-colored terrain */}
          <rect width="400" height="500" rx="16" fill={theme.palette.bg} />

          {/* Decorative terrain elements (pixel art style) */}
          <MapTerrain theme={caravan.theme as keyof typeof THEMES} />

          {/* Path lines connecting waypoints */}
          {Array.from({ length: durationDays - 1 }).map((_, i) => {
            const day = i + 1
            const pos1 = WAYPOINT_POSITIONS[day] ?? [50, 50]
            const pos2 = WAYPOINT_POSITIONS[day + 1] ?? [50, 50]
            const x1 = (pos1[0] / 100) * 400
            const y1 = (pos1[1] / 100) * 500
            const x2 = (pos2[0] / 100) * 400
            const y2 = (pos2[1] / 100) * 500
            const isDone = postedDaySet.has(day) && postedDaySet.has(day + 1)

            return (
              <line
                key={day}
                x1={x1} y1={y1} x2={x2} y2={y2}
                strokeWidth={isDone ? 3 : 2}
                stroke={isDone ? theme.palette.primary : `${theme.palette.primary}44`}
                strokeDasharray={isDone ? 'none' : '6 4'}
              />
            )
          })}

          {/* Waypoints */}
          {Array.from({ length: durationDays }).map((_, i) => {
            const day = i + 1
            const pos = WAYPOINT_POSITIONS[day] ?? [50, 50]
            const cx = (pos[0] / 100) * 400
            const cy = (pos[1] / 100) * 500
            const isDone = postedDaySet.has(day)
            const isToday = day === currentDay
            const isFuture = day > currentDay

            return (
              <g
                key={day}
                className="cursor-pointer"
                onClick={() => {
                  if (isDone) router.push(`/caravan/${caravan.id}/campfire?day=${day}`)
                  if (isToday) router.push(`/caravan/${caravan.id}/campfire?day=${day}`)
                }}
              >
                {/* Glow for today */}
                {isToday && (
                  <circle
                    cx={cx} cy={cy} r={20}
                    fill={theme.palette.primary}
                    opacity={0.2}
                    className="animate-pulse"
                  />
                )}
                {/* Stop circle */}
                <circle
                  cx={cx} cy={cy} r={isDone ? 14 : isToday ? 16 : 10}
                  fill={isDone ? theme.palette.primary : isToday ? theme.palette.primary : '#e8ddd0'}
                  stroke="white"
                  strokeWidth={2}
                  opacity={isFuture ? 0.5 : 1}
                />
                {/* Icon */}
                <text
                  x={cx} y={cy + 5}
                  textAnchor="middle"
                  fontSize={isDone ? 14 : isToday ? 16 : 10}
                >
                  {isDone ? '🔥' : isToday ? '📍' : day === durationDays ? '🏁' : ''}
                </text>
                {/* Day label */}
                {!isFuture && (
                  <text
                    x={cx} y={cy + (isToday ? 30 : 26)}
                    textAnchor="middle"
                    fontSize={9}
                    fill={theme.palette.primary}
                    fontWeight="600"
                  >
                    Day {day}
                  </text>
                )}
              </g>
            )
          })}

          {/* Crew avatars clustered at today's stop */}
          {(() => {
            const pos = WAYPOINT_POSITIONS[currentDay] ?? [50, 50]
            const cx = (pos[0] / 100) * 400
            const cy = (pos[1] / 100) * 500
            return crew.slice(0, 4).map((member, i) => (
              <text
                key={member.userId}
                x={cx - 20 + i * 12}
                y={cy - 22}
                fontSize={14}
                opacity={todayPosterIds.has(member.userId) ? 1 : 0.5}
              >
                {AVATAR_EMOJIS[member.avatarIndex]}
              </text>
            ))
          })()}
        </svg>
      </div>

      {/* Legend */}
      <div className="px-5 mt-4 max-w-sm mx-auto">
        <div className="bg-white rounded-xl border p-4 space-y-2" style={{ borderColor: `${theme.palette.primary}33` }}>
          <div className="text-xs font-semibold text-[#9a8870] uppercase tracking-wide mb-2">Legend</div>
          <div className="flex items-center gap-2 text-xs text-[#5a4e42]">
            <span>🔥</span> <span>Completed stop — tap to view campfire</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#5a4e42]">
            <span>📍</span> <span>Today&apos;s stop</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#5a4e42]">
            <span>🏁</span> <span>Final stop — archive generated here</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function MapTerrain({ theme }: { theme: keyof typeof THEMES }) {
  const t = THEMES[theme]

  // Pixel-art terrain decorations per theme
  // These are simplified CSS/SVG placeholders — replace with actual pixel art assets
  const decorations: React.ReactNode[] = []

  if (theme === 'open_road') {
    decorations.push(
      <g key="terrain">
        {/* Hills */}
        <ellipse cx={80} cy={420} rx={60} ry={30} fill={`${t.palette.secondary}55`} />
        <ellipse cx={320} cy={150} rx={50} ry={25} fill={`${t.palette.secondary}44`} />
        {/* Trees */}
        <text x={100} y={200} fontSize={20} opacity={0.4}>🌲</text>
        <text x={280} y={350} fontSize={16} opacity={0.35}>🌾</text>
        <text x={150} y={380} fontSize={14} opacity={0.3}>🌻</text>
      </g>
    )
  } else if (theme === 'into_the_wild') {
    decorations.push(
      <g key="terrain">
        <text x={60} y={180} fontSize={22} opacity={0.4}>🏔️</text>
        <text x={300} y={400} fontSize={20} opacity={0.35}>🌲</text>
        <text x={180} y={280} fontSize={18} opacity={0.3}>🦌</text>
        <text x={340} y={220} fontSize={16} opacity={0.3}>🌲</text>
      </g>
    )
  } else if (theme === 'city_week') {
    decorations.push(
      <g key="terrain">
        <text x={50} y={200} fontSize={20} opacity={0.3}>🏙️</text>
        <text x={300} y={350} fontSize={18} opacity={0.3}>🌉</text>
        <text x={180} y={150} fontSize={16} opacity={0.25}>🏛️</text>
      </g>
    )
  } else {
    decorations.push(
      <g key="terrain">
        <text x={60} y={200} fontSize={20} opacity={0.3}>⛪</text>
        <text x={310} y={380} fontSize={18} opacity={0.3}>🏘️</text>
        <text x={200} y={120} fontSize={16} opacity={0.25}>🌹</text>
      </g>
    )
  }

  return <>{decorations}</>
}
