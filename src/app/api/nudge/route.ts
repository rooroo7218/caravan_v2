import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { caravanId, targetId, dayNumber } = await request.json()

  // Max 1 nudge per sender/target/day
  const { data: existing } = await supabase
    .from('nudges')
    .select('id')
    .eq('caravan_id', caravanId)
    .eq('sender_id', user.id)
    .eq('target_id', targetId)
    .eq('day_number', dayNumber)
    .single()

  if (existing) {
    return NextResponse.json({ error: 'Already nudged today' }, { status: 429 })
  }

  const service = createAdminClient()
  await service.from('nudges').insert({
    caravan_id: caravanId,
    sender_id: user.id,
    target_id: targetId,
    day_number: dayNumber,
  })

  return NextResponse.json({ ok: true })
}
