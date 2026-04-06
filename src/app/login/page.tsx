'use client'

import { useState } from 'react'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  if (!isSupabaseConfigured()) {
    return <SetupPrompt />
  }

  const supabase = createClient()

  async function handleGoogleSignIn() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) setError(error.message)
    setLoading(false)
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOtp({
      phone: phone.startsWith('+') ? phone : `+1${phone}`,
    })
    if (error) {
      setError(error.message)
    } else {
      setStep('otp')
    }
    setLoading(false)
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data, error } = await supabase.auth.verifyOtp({
      phone: phone.startsWith('+') ? phone : `+1${phone}`,
      token: otp,
      type: 'sms',
    })
    if (error) {
      setError(error.message)
    } else if (data.user) {
      // Check if profile exists (new user → onboarding, existing → home)
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', data.user.id)
        .single()
      router.push(profile ? '/home' : '/onboarding')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#faf3e8] flex flex-col items-center justify-center px-6">
      {/* Logo / hero */}
      <div className="mb-10 text-center">
        <div className="text-6xl mb-4">🏕️</div>
        <h1 className="text-3xl font-bold text-[#2a2118] tracking-tight">Caravan</h1>
        <p className="text-[#7a6e60] mt-2 text-sm leading-relaxed max-w-xs">
          Stay on the same road,<br />even when you&apos;re not.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-4">
        {/* Google */}
        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-white border border-[#e0d8cc] rounded-xl py-3.5 text-sm font-semibold text-[#2a2118] hover:bg-[#f5f0e8] transition-colors disabled:opacity-60"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-[#e0d8cc]" />
          <span className="text-xs text-[#9a8870]">or</span>
          <div className="flex-1 h-px bg-[#e0d8cc]" />
        </div>

        {/* Phone OTP */}
        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="Phone number"
              required
              className="w-full bg-white border border-[#e0d8cc] rounded-xl px-4 py-3.5 text-sm text-[#2a2118] placeholder-[#b0a090] focus:outline-none focus:ring-2 focus:ring-[#c8762a] focus:border-transparent"
            />
            <button
              type="submit"
              disabled={loading || !phone}
              className="w-full bg-[#2a2118] text-[#fdf9f3] rounded-xl py-3.5 text-sm font-semibold hover:bg-[#1a1510] transition-colors disabled:opacity-60"
            >
              {loading ? 'Sending…' : 'Send code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <p className="text-xs text-center text-[#7a6e60]">
              Code sent to {phone} ·{' '}
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="underline"
              >
                change
              </button>
            </p>
            <input
              type="text"
              inputMode="numeric"
              value={otp}
              onChange={e => setOtp(e.target.value)}
              placeholder="6-digit code"
              maxLength={6}
              required
              className="w-full bg-white border border-[#e0d8cc] rounded-xl px-4 py-3.5 text-sm text-[#2a2118] placeholder-[#b0a090] text-center tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#c8762a] focus:border-transparent"
            />
            <button
              type="submit"
              disabled={loading || otp.length < 6}
              className="w-full bg-[#2a2118] text-[#fdf9f3] rounded-xl py-3.5 text-sm font-semibold hover:bg-[#1a1510] transition-colors disabled:opacity-60"
            >
              {loading ? 'Verifying…' : 'Verify'}
            </button>
          </form>
        )}

        {error && (
          <p className="text-xs text-center text-red-600">{error}</p>
        )}
      </div>

      <p className="mt-10 text-xs text-[#b0a090] text-center max-w-xs">
        By continuing, you agree to our Terms of Service and Privacy Policy.
        No spam, ever.
      </p>
    </div>
  )
}

function SetupPrompt() {
  return (
    <div className="min-h-screen bg-[#faf3e8] flex flex-col items-center justify-center px-6 text-center">
      <div className="text-5xl mb-5">🏕️</div>
      <h1 className="text-2xl font-bold text-[#2a2118] mb-2">Caravan</h1>
      <p className="text-sm text-[#7a6e60] mb-8 max-w-xs">
        Almost there. Connect your Supabase project to get started.
      </p>
      <div className="w-full max-w-sm bg-white border border-[#e0d8cc] rounded-xl p-5 text-left space-y-4">
        <div className="text-xs font-semibold text-[#9a8870] uppercase tracking-wide">
          Fill in .env.local
        </div>
        <div className="space-y-2 font-mono text-xs text-[#5a4e42] bg-[#faf3e8] rounded-lg p-3 leading-relaxed">
          <div><span className="text-[#c8762a]">NEXT_PUBLIC_SUPABASE_URL</span>=https://xxxx.supabase.co</div>
          <div><span className="text-[#c8762a]">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>=eyJ...</div>
          <div><span className="text-[#c8762a]">SUPABASE_SERVICE_ROLE_KEY</span>=eyJ...</div>
          <div><span className="text-[#c8762a]">DATABASE_URL</span>=postgresql://...</div>
          <div><span className="text-[#c8762a]">CRON_SECRET</span>=any-secret-string</div>
        </div>
        <p className="text-xs text-[#9a8870]">
          Then restart the dev server — the login screen will appear automatically.
        </p>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
    </svg>
  )
}
