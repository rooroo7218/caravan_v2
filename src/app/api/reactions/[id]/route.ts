import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { db, reactions } from '@/lib/db'
import { eq, and } from 'drizzle-orm'

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await db
    .delete(reactions)
    .where(
      and(
        eq(reactions.id, id),
        eq(reactions.userId, user.id) // can only delete own reactions
      )
    )

  return NextResponse.json({ ok: true })
}
