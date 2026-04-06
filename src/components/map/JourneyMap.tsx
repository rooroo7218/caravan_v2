'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { THEMES } from '@/lib/constants'

interface CaravanData {
  id: string
  name: string
  theme: string
  durationDays: number
  status: string
  creatorId: string
  startsAt: Date | string
  endsAt: Date | string
  archiveGeneratedAt?: Date | string | null
  createdAt?: Date | string
}

interface CrewMember {
  userId: string
  username: string
  avatarIndex: number
}

interface JourneyMapProps {
  caravan: CaravanData
  currentDay: number
  postedDaySet: Set<number>
  crew: CrewMember[]
  todayPosterIds: Set<string>
}

// Waypoints follow the sandy path in the SVG backgrounds
const WAYPOINT_POSITIONS: Record<number, [number, number]> = {
  1:  [180, 490],
  2:  [150, 440],
  3:  [135, 400],
  4:  [148, 355],
  5:  [162, 310],
  6:  [155, 265],
  7:  [155, 220],
  8:  [158, 175],
  9:  [168, 130],
  10: [185, 90],
}

// Map background per theme — falls back to open_road for unmapped themes
const MAP_IMAGES: Record<string, string> = {
  open_road:    '/maps/open_road.svg',
  into_the_wild: '/maps/into_the_wild.svg',
  city_week:    '/maps/open_road.svg',    // fallback until city map is made
  town_village: '/maps/open_road.svg',    // fallback until village map is made
}

const PIXEL_AVATARS = ['🧑', '👩', '🧒', '👧', '🧔', '👱', '🧓', '👦']

export function JourneyMap({ caravan, currentDay, postedDaySet, crew, todayPosterIds }: JourneyMapProps) {
  const router = useRouter()
  const theme = THEMES[caravan.theme as keyof typeof THEMES] ?? THEMES.open_road
  const durationDays = caravan.durationDays
  const mapSrc = MAP_IMAGES[caravan.theme] ?? MAP_IMAGES.open_road

  function getPos(day: number): [number, number] {
    if (WAYPOINT_POSITIONS[day]) return WAYPOINT_POSITIONS[day]
    const t = (day - 1) / Math.max(durationDays - 1, 1)
    return [180, Math.round(490 - t * 400)]
  }

  const todayPos = getPos(Math.min(currentDay, durationDays))

  return (
    <div className="min-h-screen pb-10" style={{ backgroundColor: '#1a3a6a' }}>
      {/* Header */}
      <div className="sticky top-0 z-10 border-b px-5 py-3 flex items-center gap-3 bg-[#1a2a4a] border-[#2a4a7a]">
        <Link href="/home" className="text-sm font-bold text-[#80b8e0]">
          ← Back
        </Link>
        <div className="flex-1">
          <h1 className="font-bold text-white text-sm leading-tight font-mono">
            {caravan.name}
          </h1>
          <p className="text-[10px] text-[#80a8d0] font-mono">
            Day {currentDay}/{durationDays} · {Math.round((currentDay / durationDays) * 100)}% complete
          </p>
        </div>
        {/* Pixel progress bar */}
        <div className="flex gap-0.5">
          {Array.from({ length: durationDays }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 6, height: 14,
                backgroundColor: i + 1 < currentDay
                  ? theme.palette.primary
                  : i + 1 === currentDay
                    ? `${theme.palette.primary}99`
                    : '#2a4a6a',
              }}
            />
          ))}
        </div>
      </div>

      {/* Map */}
      <div className="relative w-full max-w-sm mx-auto mt-2 px-3">
        <div style={{
          border: '4px solid #2a4a7a',
          boxShadow: '0 0 0 2px #1a3a6a, 0 8px 32px rgba(0,0,0,0.4)',
          imageRendering: 'pixelated',
        }}>
          <svg
            viewBox="0 0 360 520"
            style={{ display: 'block', width: '100%', imageRendering: 'pixelated' }}
          >
            {/* Static map background */}
            <image href={mapSrc} x="0" y="0" width="360" height="520"/>

            {/* Road segments between waypoints */}
            {Array.from({ length: durationDays - 1 }).map((_, i) => {
              const day = i + 1
              const [x1, y1] = getPos(day)
              const [x2, y2] = getPos(day + 1)
              const done = postedDaySet.has(day) && postedDaySet.has(day + 1)
              return (
                <line
                  key={day}
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={done ? '#f0d060' : '#ffffff88'}
                  strokeWidth={done ? 3 : 2}
                  strokeDasharray={done ? 'none' : '5 4'}
                  strokeLinecap="square"
                />
              )
            })}

            {/* Waypoint stops */}
            {Array.from({ length: durationDays }).map((_, i) => {
              const day = i + 1
              const [cx, cy] = getPos(day)
              const isDone = postedDaySet.has(day)
              const isToday = day === currentDay
              const isFuture = day > currentDay
              const isLast = day === durationDays
              const size = isToday ? 13 : 10

              return (
                <g
                  key={day}
                  onClick={() => { if (isDone || isToday) router.push(`/caravan/${caravan.id}/campfire?day=${day}`) }}
                  style={{ cursor: isDone || isToday ? 'pointer' : 'default' }}
                >
                  {/* Pulse ring for today */}
                  {isToday && (
                    <rect
                      x={cx - 18} y={cy - 18} width={36} height={36}
                      fill={theme.palette.primary} opacity={0.25} rx={2}
                      className="animate-pulse"
                    />
                  )}
                  {/* Shadow */}
                  <rect x={cx - size + 2} y={cy - size + 3} width={size * 2} height={size * 2} fill="#00000055" rx={1}/>
                  {/* Stop tile */}
                  <rect
                    x={cx - size} y={cy - size} width={size * 2} height={size * 2}
                    fill={isDone ? theme.palette.primary : isToday ? theme.palette.primary : isFuture ? '#506080' : '#708090'}
                    stroke={isDone || isToday ? '#ffffff' : '#304060'}
                    strokeWidth={2}
                    rx={1}
                    opacity={isFuture ? 0.6 : 1}
                  />
                  {/* Highlight pixel */}
                  {(isDone || isToday) && (
                    <rect x={cx - size + 2} y={cy - size + 2} width={4} height={2} fill="#ffffff" opacity={0.5}/>
                  )}
                  {/* Icon */}
                  {isDone && <text x={cx} y={cy + 5} textAnchor="middle" fontSize={size}  >🔥</text>}
                  {isToday && !isDone && <text x={cx} y={cy + 5} textAnchor="middle" fontSize={size}>📍</text>}
                  {!isDone && !isToday && isLast && <text x={cx} y={cy + 4} textAnchor="middle" fontSize={10}>🏁</text>}
                  {/* Day label */}
                  <rect x={cx - 12} y={cy + size + 2} width={24} height={10} fill="#0a1a2a" opacity={0.75} rx={1}/>
                  <text
                    x={cx} y={cy + size + 10}
                    textAnchor="middle" fontSize={7} fill={isFuture ? '#6a8aaa' : '#f0f0d0'}
                    fontWeight="bold" fontFamily="monospace"
                  >
                    {isToday ? 'TODAY' : isDone ? `DAY ${day}` : `DAY ${day}`}
                  </text>
                </g>
              )
            })}

            {/* Crew avatars above today's stop */}
            {crew.slice(0, 5).map((member, i) => {
              const offset = (i - Math.min(crew.length - 1, 4) / 2) * 15
              return (
                <g key={member.userId}>
                  <rect
                    x={todayPos[0] + offset - 9} y={todayPos[1] - 40}
                    width={18} height={18}
                    fill={todayPosterIds.has(member.userId) ? theme.palette.primary : '#304060'}
                    rx={2} opacity={todayPosterIds.has(member.userId) ? 1 : 0.6}
                  />
                  <text x={todayPos[0] + offset} y={todayPos[1] - 26} textAnchor="middle" fontSize={12}>
                    {PIXEL_AVATARS[member.avatarIndex % 8]}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      {/* Crew strip */}
      <div className="px-4 mt-3 max-w-sm mx-auto">
        <div className="rounded p-3 flex flex-wrap gap-3 bg-[#0a1a2a] border border-[#2a4a7a]">
          {crew.map(member => (
            <div key={member.userId} className="flex items-center gap-1.5">
              <div
                className="w-6 h-6 flex items-center justify-center text-sm rounded-sm"
                style={{ backgroundColor: todayPosterIds.has(member.userId) ? theme.palette.primary : '#2a4060' }}
              >
                {PIXEL_AVATARS[member.avatarIndex % 8]}
              </div>
              <span className="text-[10px] font-mono" style={{ color: todayPosterIds.has(member.userId) ? '#f0f0d0' : '#6a8aaa' }}>
                {member.username}{todayPosterIds.has(member.userId) ? ' ✓' : ''}
              </span>
            </div>
          ))}
          {crew.length === 0 && <p className="text-[10px] font-mono text-[#4a6a8a]">no crew yet</p>}
        </div>
        <p className="text-[10px] font-mono text-center text-[#4a6a8a] mt-2">
          tap 🔥 to view photos from that stop
        </p>
      </div>
    </div>
  )
}
