import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

// Vercel cron — runs hourly
export async function GET(request: Request) {
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date().toISOString()
  const service = createAdminClient()

  // Activate pending caravans whose start date has arrived
  const { data: pendingCaravans } = await service
    .from('caravans')
    .select('id')
    .eq('status', 'pending')
    .lte('starts_at', now)

  let activated = 0
  for (const caravan of (pendingCaravans ?? [])) {
    const { data: members } = await service
      .from('caravan_members')
      .select('status')
      .eq('caravan_id', caravan.id)

    const allConfirmed = (members ?? []).every((m: { status: string }) => m.status === 'confirmed')
    if (allConfirmed && (members?.length ?? 0) >= 2) {
      await service.from('caravans').update({ status: 'active' }).eq('id', caravan.id)
      activated++
    }
  }

  // Trigger archive generation for active caravans past end date
  const { data: completableCaravans } = await service
    .from('caravans')
    .select('id')
    .eq('status', 'active')
    .lte('ends_at', now)

  for (const caravan of (completableCaravans ?? [])) {
    await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/archive/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.CRON_SECRET}`,
      },
      body: JSON.stringify({ caravanId: caravan.id }),
    })
  }

  return NextResponse.json({
    activated,
    archived: completableCaravans?.length ?? 0,
  })
}
