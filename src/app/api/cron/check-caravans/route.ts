import { NextResponse } from 'next/server'
import { db, caravans, caravanMembers } from '@/lib/db'
import { eq, and, lte } from 'drizzle-orm'

// Vercel cron — runs hourly
// 1. Activates pending caravans where all members confirmed + start date reached
// 2. Triggers archive generation for completed caravans

export async function GET(request: Request) {
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()

  // Activate pending caravans whose start date has arrived
  const pendingCaravans = await db.query.caravans.findMany({
    where: and(
      eq(caravans.status, 'pending'),
      lte(caravans.startsAt, now)
    ),
  })

  for (const caravan of pendingCaravans) {
    // Check all members confirmed
    const members = await db.query.caravanMembers.findMany({
      where: eq(caravanMembers.caravanId, caravan.id),
    })
    const allConfirmed = members.every(m => m.status === 'confirmed')

    if (allConfirmed && members.length >= 2) {
      await db
        .update(caravans)
        .set({ status: 'active' })
        .where(eq(caravans.id, caravan.id))
    }
  }

  // Trigger archive generation for active caravans past their end date
  const completableCaravans = await db.query.caravans.findMany({
    where: and(
      eq(caravans.status, 'active'),
      lte(caravans.endsAt, now)
    ),
  })

  for (const caravan of completableCaravans) {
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
    activated: pendingCaravans.length,
    archived: completableCaravans.length,
  })
}
