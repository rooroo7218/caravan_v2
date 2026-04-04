'use client'

interface ShareArchiveButtonProps {
  shareUrl: string
  caravanName: string
}

export function ShareArchiveButton({ shareUrl, caravanName }: ShareArchiveButtonProps) {
  async function handleShare() {
    if (navigator.share) {
      await navigator.share({
        title: `${caravanName} — Caravan`,
        text: `Check out our journey: ${caravanName}`,
        url: shareUrl,
      })
    } else {
      await navigator.clipboard.writeText(shareUrl)
      alert('Link copied to clipboard!')
    }
  }

  return (
    <button
      onClick={handleShare}
      className="w-full bg-[#2a2118] text-[#fdf9f3] rounded-xl py-4 text-sm font-bold hover:bg-[#1a1510] transition-colors flex items-center justify-center gap-2"
    >
      <span>📤</span>
      <span>Share this archive</span>
    </button>
  )
}
