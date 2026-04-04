'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { AVATAR_COUNT, AVATAR_NAMES } from '@/lib/constants'

export default function OnboardingPage() {
  const [username, setUsername] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const supabase = createClient()
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }

    const { error } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        username: username.trim().toLowerCase(),
        avatar_index: selectedAvatar,
      })

    if (error) {
      if (error.code === '23505') {
        setError('That username is taken. Try another.')
      } else {
        setError(error.message)
      }
    } else {
      router.push('/home')
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#faf3e8] flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-[#2a2118] mb-1">Pick your traveller</h1>
        <p className="text-sm text-[#7a6e60] mb-8">
          Your pixel avatar represents you on every Caravan journey.
        </p>

        {/* Avatar grid */}
        <div className="grid grid-cols-4 gap-3 mb-8">
          {Array.from({ length: AVATAR_COUNT }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSelectedAvatar(i)}
              className={`
                aspect-square rounded-xl flex flex-col items-center justify-center gap-1
                border-2 transition-all
                ${selectedAvatar === i
                  ? 'border-[#c8762a] bg-[#fdf3e3] shadow-sm scale-105'
                  : 'border-[#e0d8cc] bg-white hover:border-[#c8b89a]'
                }
              `}
            >
              {/* Avatar sprite placeholder — replace with pixel art PNGs */}
              <AvatarSprite index={i} selected={selectedAvatar === i} />
              <span className="text-[9px] text-[#9a8870] font-medium">
                {AVATAR_NAMES[i]}
              </span>
            </button>
          ))}
        </div>

        {/* Selected avatar display */}
        <div className="flex items-center gap-3 mb-6 p-3 bg-white rounded-xl border border-[#e0d8cc]">
          <div className="w-12 h-12 rounded-full bg-[#fdf3e3] border-2 border-[#c8762a] flex items-center justify-center text-2xl">
            <AvatarSprite index={selectedAvatar} selected large />
          </div>
          <div>
            <div className="text-sm font-semibold text-[#2a2118]">{AVATAR_NAMES[selectedAvatar]}</div>
            <div className="text-xs text-[#9a8870]">Ready to wander</div>
          </div>
        </div>

        {/* Username */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#7a6e60] mb-1.5 uppercase tracking-wide">
              Choose a username
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value.replace(/[^a-z0-9_]/gi, '').toLowerCase())}
              placeholder="yourname"
              maxLength={20}
              required
              className="w-full bg-white border border-[#e0d8cc] rounded-xl px-4 py-3 text-sm text-[#2a2118] placeholder-[#b0a090] focus:outline-none focus:ring-2 focus:ring-[#c8762a] focus:border-transparent"
            />
            <p className="text-xs text-[#b0a090] mt-1">Letters, numbers, underscores only</p>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="w-full bg-[#2a2118] text-[#fdf9f3] rounded-xl py-3.5 text-sm font-semibold hover:bg-[#1a1510] transition-colors disabled:opacity-60 mt-2"
          >
            {loading ? 'Setting up…' : 'Start wandering →'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Pixel art avatar placeholder — replace with actual sprite PNGs from /public/avatars/
function AvatarSprite({ index, selected, large }: { index: number; selected?: boolean; large?: boolean }) {
  const emojis = ['🧑', '👩', '👦', '👧', '🧔', '👱', '🧒', '🧓']
  return (
    <span className={large ? 'text-2xl' : 'text-xl'} style={{ opacity: selected ? 1 : 0.8 }}>
      {emojis[index]}
    </span>
  )
}
