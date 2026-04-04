import Link from 'next/link'

interface ProgressTrailProps {
  durationDays: number
  currentDay: number
  caravanId: string
}

export function ProgressTrail({ durationDays, currentDay, caravanId }: ProgressTrailProps) {
  const percent = Math.round((currentDay / durationDays) * 100)

  return (
    <div className="bg-white border border-[#e0d8cc] rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-[#9a8870] uppercase tracking-wide">
          Journey progress
        </span>
        <span className="text-xs text-[#7a6e60] font-medium">{percent}% there</span>
      </div>

      <div className="flex items-center gap-0">
        {Array.from({ length: durationDays }).map((_, i) => {
          const day = i + 1
          const isDone = day < currentDay
          const isToday = day === currentDay
          const isFuture = day > currentDay
          const isLast = day === durationDays

          return (
            <div key={day} className="flex items-center flex-1">
              <Link
                href={isDone ? `/caravan/${caravanId}/campfire?day=${day}` : '#'}
                className={`
                  flex-shrink-0 flex items-center justify-center rounded-full font-bold transition-all
                  ${isToday ? 'w-7 h-7 text-xs bg-[#2a2118] text-[#fdf9f3] shadow-sm' :
                    isDone ? 'w-5 h-5 text-[10px] bg-[#7ab87a] text-white' :
                    'w-5 h-5 bg-transparent border-2 border-[#d8d0c4] text-[10px] text-[#b0a090]'
                  }
                `}
              >
                {isDone ? '🔥' : isToday ? day : isLast ? '🏁' : ''}
              </Link>
              {!isLast && (
                <div className={`flex-1 h-0.5 mx-0.5 ${isDone ? 'bg-[#7ab87a]' : 'bg-[#e0d8cc]'}`} />
              )}
            </div>
          )
        })}
      </div>

      <p className="text-xs text-[#9a8870] mt-3 text-center">
        Day {currentDay} of {durationDays}
      </p>
    </div>
  )
}
