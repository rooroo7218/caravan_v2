import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { db, posts, caravanMembers } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import { addMinutes } from 'date-fns'
import { POST_EDIT_WINDOW_MINUTES } from '@/lib/constants'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { caravanId, dayNumber, photoUrl, photoPath, caption, city } = body

  // Verify user is a confirmed member of this caravan
  const membership = await db.query.caravanMembers.findFirst({
    where: and(
      eq(caravanMembers.caravanId, caravanId),
      eq(caravanMembers.userId, user.id),
      eq(caravanMembers.status, 'confirmed')
    ),
  })

  if (!membership) {
    return NextResponse.json({ error: 'Not a member of this caravan' }, { status: 403 })
  }

  // One post per day per user
  const existing = await db.query.posts.findFirst({
    where: and(
      eq(posts.caravanId, caravanId),
      eq(posts.userId, user.id),
      eq(posts.dayNumber, dayNumber)
    ),
  })

  if (existing) {
    return NextResponse.json({ error: 'Already posted today' }, { status: 409 })
  }

  const now = new Date()
  const [post] = await db
    .insert(posts)
    .values({
      caravanId,
      dayNumber,
      userId: user.id,
      photoUrl,
      photoPath,
      caption: caption ?? null,
      city: city ?? null,
      editableUntil: addMinutes(now, POST_EDIT_WINDOW_MINUTES),
    })
    .returning()

  return NextResponse.json({ id: post.id })
}
