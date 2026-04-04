import Link from 'next/link'
import type { Prompt } from '@/lib/db/schema'

interface PromptCardProps {
  prompt: Prompt
  hasPosted: boolean
  caravanId: string
  dayNumber: number
  unlocksAt: Date
}

export function PromptCard({ prompt, hasPosted, caravanId, dayNumber, unlocksAt }: PromptCardProps) {
  const isUnlocked = new Date() >= new Date(unlocksAt)

  if (hasPosted) {
    return (
      <div className="bg-[#f0faf0] border border-[#7ab87a] rounded-xl p-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[#7ab87a] text-sm font-bold">✓ Stop posted!</span>
        </div>
        <p className="text-xs text-[#5a9a5a] leading-relaxed">{prompt.body}</p>
        <p className="text-xs text-[#7ab87a] mt-2 font-medium">
          Edit window closes 30 min after posting
        </p>
      </div>
    )
  }

  if (!isUnlocked) {
    return (
      <div className="bg-white border border-dashed border-[#c8b89a] rounded-xl p-4 opacity-70">
        <div className="text-xs font-semibold text-[#9a8870] uppercase tracking-wide mb-1">
          Today&apos;s stop unlocks at 8am
        </div>
        <div className="text-sm text-[#b0a090]">Come back this morning to see today&apos;s prompt.</div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-[#e0d8cc] rounded-xl p-4">
      <div className="text-xs font-semibold text-[#9a8870] uppercase tracking-wide mb-2">
        Today&apos;s stop
      </div>
      <h2 className="text-base font-bold text-[#2a2118] mb-1">{prompt.title}</h2>
      <p className="text-sm text-[#5a4e42] leading-relaxed mb-4">{prompt.body}</p>
      <Link
        href={`/caravan/${caravanId}/post?day=${dayNumber}`}
        className="block w-full bg-[#2a2118] text-[#fdf9f3] rounded-lg py-3 text-sm font-semibold text-center hover:bg-[#1a1510] transition-colors"
      >
        Share my stop 📷
      </Link>
    </div>
  )
}
