'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

// Extracts caravan ID from current URL if present
function useCaravanId() {
  const pathname = usePathname()
  const match = pathname.match(/\/caravan\/([^/]+)/)
  return match?.[1] ?? null
}

export function DevNav() {
  const pathname = usePathname()
  const caravanId = useCaravanId()
  const [open, setOpen] = useState(false)

  const staticLinks = [
    { label: 'Login', href: '/login' },
    { label: 'Onboarding', href: '/onboarding' },
    { label: 'Home', href: '/home' },
    { label: 'Create Caravan', href: '/caravan/create' },
  ]

  const dynamicLinks = caravanId ? [
    { label: 'Caravan → Map', href: `/caravan/${caravanId}/map` },
    { label: 'Caravan → Campfire', href: `/caravan/${caravanId}/campfire` },
    { label: 'Caravan → Post', href: `/caravan/${caravanId}/post` },
  ] : []

  const allLinks = [...staticLinks, ...(dynamicLinks.length ? [null, ...dynamicLinks] : [])]

  return (
    <div className="fixed top-2 right-2 z-50">
      <button
        onClick={() => setOpen(o => !o)}
        className="bg-[#2a2118] text-white text-xs font-mono px-3 py-1.5 rounded-lg shadow-lg hover:bg-[#3a3128] transition-colors"
      >
        {open ? '✕ nav' : '☰ nav'}
      </button>

      {open && (
        <div className="absolute top-9 right-0 bg-[#2a2118] rounded-xl shadow-xl overflow-hidden min-w-48">
          {allLinks.map((link, i) =>
            link === null ? (
              <div key={i} className="h-px bg-white/10 mx-3" />
            ) : (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block px-4 py-2.5 text-xs font-mono transition-colors ${
                  pathname === link.href || pathname.startsWith(link.href + '/')
                    ? 'bg-white/15 text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            )
          )}
          {!caravanId && (
            <p className="px-4 py-2 text-[10px] text-white/30 font-mono">
              visit a caravan for dynamic links
            </p>
          )}
        </div>
      )}
    </div>
  )
}
