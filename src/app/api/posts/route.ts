import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { addMinutes } from 'date-fns'
import { POST_EDIT_WINDOW_MINUTES } from '@/lib/constants'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { caravanId, dayNumber, photoUrl, photoPath, caption, city } = body

  // Verify user is a confirmed member
  const { data: membership } = await supabase
    .from('caravan_members')
    .select('id')
    .eq('caravan_id', caravanId)
    .eq('user_id', user.id)
    .eq('status', 'confirmed')
    .single()

  if (!membership) {
    return NextResponse.json({ error: 'Not a member of this caravan' }, { status: 403 })
  }

  // One post per day per user
  const { data: existing } = await supabase
    .from('posts')
    .select('id')
    .eq('caravan_id', caravanId)
    .eq('user_id', user.id)
    .eq('day_number', dayNumber)
    .single()

  if (existing) {
    return NextResponse.json({ error: 'Already posted today' }, { status: 409 })
  }

  const service = createAdminClient()
  const now = new Date()

  const { data: post, error } = await service
    .from('posts')
    .insert({
      caravan_id: caravanId,
      day_number: dayNumber,
      user_id: user.id,
      photo_url: photoUrl,
      photo_path: photoPath,
      caption: caption ?? null,
      city: city ?? null,
      editable_until: addMinutes(now, POST_EDIT_WINDOW_MINUTES).toISOString(),
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ id: post.id })
}
