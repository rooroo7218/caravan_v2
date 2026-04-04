import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { db, nudges } from '@/lib/db'
import { eq, and } from 'drizzle-orm'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { caravanId, targetId, dayNumber } = await request.json()

  // Check: max 1 nudge per sender/target/day
  const existing = await db.query.nudges.findFirst({
    where: and(
      eq(nudges.caravanId, caravanId),
      eq(nudges.senderId, user.id),
      eq(nudges.targetId, targetId),
      eq(nudges.dayNumber, dayNumber)
    ),
  })

  if (existing) {
    return NextResponse.json({ error: 'Already nudged today' }, { status: 429 })
  }

  await db.insert(nudges).values({
    caravanId,
    senderId: user.id,
    targetId,
    dayNumber,
  })

  // TODO: send push notification via FCM/APNs
  // For MVP: Supabase edge function or a direct FCM call

  return NextResponse.json({ ok: true })
}
