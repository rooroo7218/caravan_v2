'use client'

import { useState, useRef, use } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { STORAGE_BUCKETS, POST_EDIT_WINDOW_MINUTES } from '@/lib/constants'
import { v4 as uuidv4 } from 'uuid'
import Image from 'next/image'

export default function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: caravanId } = use(params)
  const searchParams = useSearchParams()
  const dayNumber = Number(searchParams.get('day') ?? 1)
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [city, setCity] = useState('')
  const [includeCity, setIncludeCity] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      setError('Photo must be under 10MB')
      return
    }
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!photo) {
      setError('Please select a photo')
      return
    }
    setLoading(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }

    // Upload photo to Supabase Storage
    const ext = photo.name.split('.').pop() ?? 'jpg'
    const path = `${user.id}/${caravanId}/day-${dayNumber}-${uuidv4()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.posts)
      .upload(path, photo, { contentType: photo.type, upsert: false })

    if (uploadError) {
      setError('Upload failed: ' + uploadError.message)
      setLoading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from(STORAGE_BUCKETS.posts)
      .getPublicUrl(path)

    // Create post
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caravanId,
        dayNumber,
        photoUrl: publicUrl,
        photoPath: path,
        caption: caption.trim() || null,
        city: includeCity && city.trim() ? city.trim() : null,
      }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'Failed to post')
      // Clean up orphaned upload
      await supabase.storage.from(STORAGE_BUCKETS.posts).remove([path])
      setLoading(false)
      return
    }

    router.push(`/caravan/${caravanId}/campfire?day=${dayNumber}&posted=1`)
  }

  return (
    <div className="min-h-screen bg-[#faf3e8] pb-10">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#fdf9f3] border-b border-[#e0d8cc] px-5 py-4 flex items-center gap-3">
        <button onClick={() => router.back()} className="text-[#7a6e60] text-sm">← Back</button>
        <h1 className="font-bold text-[#2a2118] text-base">Share your stop</h1>
      </div>

      <form onSubmit={handleSubmit} className="px-5 py-6 max-w-lg mx-auto space-y-5">
        {/* Photo selection */}
        <div>
          {preview ? (
            <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-[#e8ddd0]">
              <Image src={preview} alt="Your photo" fill className="object-cover" />
              <button
                type="button"
                onClick={() => { setPreview(null); setPhoto(null) }}
                className="absolute top-3 right-3 bg-black/50 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm hover:bg-black/70 transition-colors"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-[4/3] bg-white border-2 border-dashed border-[#c8b89a] rounded-xl flex flex-col items-center justify-center gap-3 hover:bg-[#fdf9f3] transition-colors"
            >
              <span className="text-4xl">📷</span>
              <span className="text-sm font-semibold text-[#7a6e60]">Take or choose a photo</span>
              <span className="text-xs text-[#b0a090]">Max 10MB</span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Caption */}
        <div>
          <label className="block text-xs font-semibold text-[#7a6e60] uppercase tracking-wide mb-2">
            Caption <span className="font-normal text-[#b0a090] normal-case">(optional)</span>
          </label>
          <textarea
            value={caption}
            onChange={e => setCaption(e.target.value.slice(0, 140))}
            placeholder="What did you notice?"
            rows={2}
            className="w-full bg-white border border-[#e0d8cc] rounded-xl px-4 py-3 text-sm text-[#2a2118] placeholder-[#b0a090] focus:outline-none focus:ring-2 focus:ring-[#c8762a] resize-none"
          />
          <p className="text-xs text-right text-[#b0a090] mt-1">{caption.length}/140</p>
        </div>

        {/* Location */}
        <div>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setIncludeCity(!includeCity)}
              className={`w-10 h-6 rounded-full transition-colors relative ${includeCity ? 'bg-[#c8762a]' : 'bg-[#d8d0c4]'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${includeCity ? 'translate-x-5' : 'translate-x-1'}`} />
            </div>
            <span className="text-sm text-[#5a4e42]">Share my city</span>
          </label>
          {includeCity && (
            <input
              type="text"
              value={city}
              onChange={e => setCity(e.target.value)}
              placeholder="e.g. Austin, TX"
              className="mt-2 w-full bg-white border border-[#e0d8cc] rounded-xl px-4 py-3 text-sm text-[#2a2118] placeholder-[#b0a090] focus:outline-none focus:ring-2 focus:ring-[#c8762a]"
            />
          )}
          <p className="text-xs text-[#b0a090] mt-1">City-level only. Precise location is never stored.</p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading || !photo}
          className="w-full bg-[#2a2118] text-[#fdf9f3] rounded-xl py-4 text-sm font-bold hover:bg-[#1a1510] transition-colors disabled:opacity-60"
        >
          {loading ? 'Posting…' : 'Post to campfire 🔥'}
        </button>
      </form>
    </div>
  )
}
