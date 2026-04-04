import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { db, reactions } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import type { reactionTypeEnum } from '@/lib/db/schema'

type ReactionType = typeof reactionTypeEnum.enumValues[number]

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { postId, type } = await request.json()

  const [reaction] = await db
    .insert(reactions)
    .values({ postId, userId: user.id, type: type as ReactionType })
    .onConflictDoNothing()
    .returning()

  return NextResponse.json({ id: reaction?.id })
}
