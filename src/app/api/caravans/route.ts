import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { v4 as uuidv4 } from 'uuid'
import { addDays, setHours, startOfDay } from 'date-fns'
import { PROMPT_UNLOCK_HOUR, PROMPT_PREVIEW_HOUR } from '@/lib/constants'

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: memberships } = await supabase
    .from('caravan_members')
    .select('caravan_id')
    .eq('user_id', user.id)
    .eq('status', 'confirmed')

  if (!memberships || memberships.length === 0) return NextResponse.json([])

  const { data: userCaravans } = await supabase
    .from('caravans')
    .select('*')
    .in('id', memberships.map((m: { caravan_id: string }) => m.caravan_id))

  return NextResponse.json(userCaravans ?? [])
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

  const service = createAdminClient()

  const { data: caravan, error: caravanErr } = await service
    .from('caravans')
    .insert({
      name,
      theme,
      duration_days: durationDays,
      status: 'pending',
      creator_id: user.id,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
    })
    .select()
    .single()

  if (caravanErr || !caravan) {
    return NextResponse.json({ error: caravanErr?.message }, { status: 500 })
  }

  const { error: memberErr } = await service.from('caravan_members').insert({
    caravan_id: caravan.id,
    user_id: user.id,
    status: 'confirmed',
    confirmed_at: new Date().toISOString(),
  })

  if (memberErr) {
    console.error('caravan_members insert failed:', memberErr)
    return NextResponse.json({ error: `Member insert failed: ${memberErr.message}` }, { status: 500 })
  }

  const { data: themePrompts } = await service
    .from('prompts')
    .select('id')
    .eq('theme', theme)

  if (themePrompts && themePrompts.length >= durationDays) {
    const shuffled = (themePrompts as { id: string }[]).sort(() => Math.random() - 0.5).slice(0, durationDays)
    const days = shuffled.map((prompt, i) => {
      const dayDate = addDays(startsAt, i)
      return {
        caravan_id: caravan.id,
        day_number: i + 1,
        prompt_id: prompt.id,
        unlocks_at: setHours(dayDate, PROMPT_UNLOCK_HOUR).toISOString(),
        preview_at: setHours(addDays(dayDate, -1), PROMPT_PREVIEW_HOUR).toISOString(),
      }
    })
    await service.from('caravan_days').insert(days)
  }

  for (const email of (inviteEmails as string[])) {
    const trimmed = email.trim()
    if (!trimmed) continue
    const inviteToken = uuidv4()
    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/caravan/join?token=${inviteToken}`
    console.log(`Invite URL for ${trimmed}: ${inviteUrl}`) // TODO: send via email
  }

  return NextResponse.json({ id: caravan.id })
}
