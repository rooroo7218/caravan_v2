import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { db, caravans, caravanMembers, caravanDays, prompts } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import { v4 as uuidv4 } from 'uuid'
import { addDays, setHours, startOfDay } from 'date-fns'
import { PROMPT_UNLOCK_HOUR, PROMPT_PREVIEW_HOUR } from '@/lib/constants'
import type { journeyThemeEnum } from '@/lib/db/schema'

type JourneyTheme = typeof journeyThemeEnum.enumValues[number]

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const memberships = await db
    .select({
      caravanId: caravanMembers.caravanId,
      status: caravanMembers.status,
    })
    .from(caravanMembers)
    .where(
      and(
        eq(caravanMembers.userId, user.id),
        eq(caravanMembers.status, 'confirmed')
      )
    )

  if (memberships.length === 0) return NextResponse.json([])

  const caravanIds = memberships.map(m => m.caravanId)
  const userCaravans = await db
    .select()
    .from(caravans)
    .where(eq(caravans.id, caravanIds[0])) // TODO: use inArray when multiple

  return NextResponse.json(userCaravans)
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { name, theme, durationDays, startDate, inviteEmails } = body

  if (!name || !theme || !durationDays || !inviteEmails?.length) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const start = startDate === 'today' ? new Date() : new Date(startDate)
  const startsAt = startOfDay(start)
  const endsAt = addDays(startsAt, durationDays - 1)

  // Create caravan
  const [caravan] = await db
    .insert(caravans)
    .values({
      name,
      theme: theme as JourneyTheme,
      durationDays,
      status: 'pending',
      creatorId: user.id,
      startsAt,
      endsAt,
    })
    .returning()

  // Add creator as confirmed member
  await db.insert(caravanMembers).values({
    caravanId: caravan.id,
    userId: user.id,
    status: 'confirmed',
    confirmedAt: new Date(),
  })

  // Assign prompts to each day
  const themePrompts = await db
    .select()
    .from(prompts)
    .where(eq(prompts.theme, theme as JourneyTheme))

  if (themePrompts.length >= durationDays) {
    const shuffled = themePrompts.sort(() => Math.random() - 0.5).slice(0, durationDays)
    const days = shuffled.map((prompt, i) => {
      const dayDate = addDays(startsAt, i)
      return {
        caravanId: caravan.id,
        dayNumber: i + 1,
        promptId: prompt.id,
        unlocksAt: setHours(dayDate, PROMPT_UNLOCK_HOUR),
        previewAt: setHours(addDays(dayDate, -1), PROMPT_PREVIEW_HOUR),
      }
    })
    await db.insert(caravanDays).values(days)
  }

  // Send invites (create pending member records + send emails via Supabase)
  for (const email of inviteEmails) {
    const trimmed = email.trim()
    if (!trimmed) continue

    const inviteToken = uuidv4()

    // Check if user exists via profiles (email lookup handled by auth provider)
    // For now, create invite record without userId — user claims it on join via token
    // TODO: cross-reference auth.users by email using service role if needed

    // Send invite email via Supabase (or your email provider)
    // For MVP: use the invite link pattern
    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/caravan/join?token=${inviteToken}`
    console.log(`Invite URL for ${trimmed}: ${inviteUrl}`) // TODO: send via email
  }

  return NextResponse.json({ id: caravan.id })
}
