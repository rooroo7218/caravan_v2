'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { THEMES, DURATIONS, DEFAULT_DURATION, MIN_CREW, MAX_CREW, GENERATED_NAMES } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

type Theme = keyof typeof THEMES

export default function CreateCaravanPage() {
  const router = useRouter()
  const supabase = createClient()

  const [name, setName] = useState('')
  useEffect(() => {
    setName(GENERATED_NAMES[Math.floor(Math.random() * GENERATED_NAMES.length)])
  }, [])
  const [theme, setTheme] = useState<Theme>('open_road')
  const [duration, setDuration] = useState<number>(DEFAULT_DURATION)
  const [startDate, setStartDate] = useState<'today' | string>('today')
  const [inviteEmails, setInviteEmails] = useState([''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function addInviteField() {
    if (inviteEmails.length < MAX_CREW - 1) {
      setInviteEmails([...inviteEmails, ''])
    }
  }

  function updateInvite(index: number, value: string) {
    setInviteEmails(inviteEmails.map((e, i) => i === index ? value : e))
  }

  function removeInvite(index: number) {
    if (inviteEmails.length > 1) {
      setInviteEmails(inviteEmails.filter((_, i) => i !== index))
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const validInvites = inviteEmails.filter(e => e.trim())
    if (validInvites.length < MIN_CREW - 1) {
      setError(`Add at least ${MIN_CREW - 1} friend to start a Caravan.`)
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/caravans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          theme,
          durationDays: duration,
          startDate,
          inviteEmails: validInvites,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || `Failed to create Caravan (${res.status})`)
        setLoading(false)
      } else {
        router.push('/home')
      }
    } catch (err) {
      setError(`Network error: ${String(err)}`)
      setLoading(false)
    }
  }

  const themeData = THEMES[theme]

  return (
    <div className="min-h-screen bg-[#faf3e8] pb-24">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#faf3e8] border-b border-[#e0d8cc] px-5 py-4 flex items-center gap-3">
        <button onClick={() => router.back()} className="text-[#7a6e60] text-sm">← Back</button>
        <h1 className="font-bold text-[#2a2118] text-base">New Caravan</h1>
      </div>

      <form onSubmit={handleCreate} className="px-5 py-6 space-y-8 max-w-lg mx-auto">

        {/* Name */}
        <div>
          <label className="block text-xs font-semibold text-[#7a6e60] uppercase tracking-wide mb-2">
            Journey name
          </label>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={40}
              required
              className="flex-1 bg-white border border-[#e0d8cc] rounded-xl px-4 py-3 text-sm text-[#2a2118] focus:outline-none focus:ring-2 focus:ring-[#c8762a] focus:border-transparent"
            />
            <button
              type="button"
              onClick={() => setName(GENERATED_NAMES[Math.floor(Math.random() * GENERATED_NAMES.length)])}
              className="px-3 py-3 bg-white border border-[#e0d8cc] rounded-xl text-[#7a6e60] hover:bg-[#f5f0e8] transition-colors text-sm"
              title="Generate new name"
            >
              ✨
            </button>
          </div>
        </div>

        {/* Theme */}
        <div>
          <label className="block text-xs font-semibold text-[#7a6e60] uppercase tracking-wide mb-2">
            Journey theme
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(THEMES) as Theme[]).map(t => {
              const td = THEMES[t]
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`
                    p-3 rounded-xl border-2 text-left transition-all
                    ${theme === t ? 'border-[#c8762a] shadow-sm' : 'border-[#e0d8cc] bg-white'}
                  `}
                  style={theme === t ? { backgroundColor: td.palette.bg } : {}}
                >
                  <div className="text-sm font-semibold text-[#2a2118]">{td.label}</div>
                  <div className="text-xs text-[#9a8870] mt-0.5 leading-tight">{td.description}</div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Duration */}
        <div>
          <label className="block text-xs font-semibold text-[#7a6e60] uppercase tracking-wide mb-2">
            Duration
          </label>
          <div className="flex gap-2">
            {DURATIONS.map(d => (
              <button
                key={d}
                type="button"
                onClick={() => setDuration(d)}
                className={`
                  flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all
                  ${duration === d
                    ? 'border-[#c8762a] bg-[#fdf3e3] text-[#c8762a]'
                    : 'border-[#e0d8cc] bg-white text-[#7a6e60] hover:border-[#c8b89a]'
                  }
                `}
              >
                {d} days
                {d === DEFAULT_DURATION && (
                  <span className="block text-[9px] font-normal mt-0.5">
                    {duration === d ? '✓ recommended' : 'recommended'}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Start date */}
        <div>
          <label className="block text-xs font-semibold text-[#7a6e60] uppercase tracking-wide mb-2">
            Start date
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStartDate('today')}
              className={`
                flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all
                ${startDate === 'today'
                  ? 'border-[#c8762a] bg-[#fdf3e3] text-[#c8762a]'
                  : 'border-[#e0d8cc] bg-white text-[#7a6e60]'
                }
              `}
            >
              Today
            </button>
            <input
              type="date"
              min={new Date().toISOString().split('T')[0]}
              max={new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
              value={startDate === 'today' ? '' : startDate}
              onChange={e => setStartDate(e.target.value)}
              onFocus={() => setStartDate(new Date().toISOString().split('T')[0])}
              placeholder="Pick a date"
              className={`
                flex-1 bg-white border-2 rounded-xl px-3 py-3 text-sm text-[#2a2118] focus:outline-none focus:ring-2 focus:ring-[#c8762a]
                ${startDate !== 'today' ? 'border-[#c8762a]' : 'border-[#e0d8cc]'}
              `}
            />
          </div>
          <p className="text-xs text-[#9a8870] mt-1.5">
            Caravan starts once all friends confirm — you have 24h after invites go out.
          </p>
        </div>

        {/* Invite friends */}
        <div>
          <label className="block text-xs font-semibold text-[#7a6e60] uppercase tracking-wide mb-2">
            Invite your crew
          </label>
          <p className="text-xs text-[#9a8870] mb-3">
            {MIN_CREW - 1}–{MAX_CREW - 1} friends · they&apos;ll get a link to join
          </p>
          <div className="space-y-2">
            {inviteEmails.map((email, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={e => updateInvite(i, e.target.value)}
                  placeholder={`Friend ${i + 1} email`}
                  className="flex-1 bg-white border border-[#e0d8cc] rounded-xl px-4 py-3 text-sm text-[#2a2118] placeholder-[#b0a090] focus:outline-none focus:ring-2 focus:ring-[#c8762a] focus:border-transparent"
                />
                {inviteEmails.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeInvite(i)}
                    className="px-3 py-3 text-[#9a8870] hover:text-red-500 transition-colors"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          {inviteEmails.length < MAX_CREW - 1 && (
            <button
              type="button"
              onClick={addInviteField}
              className="mt-2 text-sm text-[#c8762a] font-medium hover:text-[#a05a1e] transition-colors"
            >
              + Add another friend
            </button>
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {/* Preview + submit */}
        <div className="bg-white rounded-xl border border-[#e0d8cc] p-4">
          <div className="text-xs font-semibold text-[#9a8870] uppercase tracking-wide mb-2">Summary</div>
          <div className="text-sm text-[#2a2118] space-y-1">
            <div suppressHydrationWarning><span className="text-[#9a8870]">Name:</span> {name}</div>
            <div><span className="text-[#9a8870]">Theme:</span> {themeData.label}</div>
            <div><span className="text-[#9a8870]">Length:</span> {duration} days · ~5 min/day</div>
            <div><span className="text-[#9a8870]">Crew:</span> You + {inviteEmails.filter(e => e.trim()).length} friend{inviteEmails.filter(e => e.trim()).length !== 1 ? 's' : ''}</div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#2a2118] text-[#fdf9f3] rounded-xl py-4 text-sm font-bold hover:bg-[#1a1510] transition-colors disabled:opacity-60"
        >
          {loading ? 'Creating…' : 'Create Caravan 🏕️'}
        </button>
      </form>
    </div>
  )
}
