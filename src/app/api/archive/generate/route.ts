import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { db, caravans, archives, posts, caravanMembers, profiles, caravanDays, prompts } from '@/lib/db'
import { eq, and } from 'drizzle-orm'
import { STORAGE_BUCKETS, THEMES } from '@/lib/constants'

// This route is called by a scheduled job (Supabase Edge Function cron or Vercel cron)
// after the final day of a Caravan ends (midnight of endsAt).
// Authorization: bearer token checked against CRON_SECRET env var.

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { caravanId } = await request.json()

  const caravan = await db.query.caravans.findFirst({
    where: and(
      eq(caravans.id, caravanId),
      eq(caravans.status, 'active')
    ),
  })

  if (!caravan) {
    return NextResponse.json({ error: 'Caravan not found or not active' }, { status: 404 })
  }

  // Check if archive already exists
  const existing = await db.query.archives.findFirst({
    where: eq(archives.caravanId, caravanId),
  })

  if (existing?.generatedAt) {
    return NextResponse.json({ id: existing.id, cached: true })
  }

  // Create archive record (placeholder while generating)
  let archive = existing
  if (!archive) {
    const [created] = await db
      .insert(archives)
      .values({ caravanId, isPublic: true })
      .returning()
    archive = created
  }

  // Mark caravan as completed
  await db
    .update(caravans)
    .set({ status: 'completed', archiveGeneratedAt: new Date() })
    .where(eq(caravans.id, caravanId))

  // Mark archive as generated (image generation is async / best-effort)
  await db
    .update(archives)
    .set({ generatedAt: new Date() })
    .where(eq(archives.id, archive.id))

  // TODO: Queue actual image generation with Sharp
  // For now the archive page renders from DB data directly
  // When image generation is ready:
  //   1. Fetch all post photos from Supabase Storage
  //   2. Composite them into a scrapbook PNG using Sharp
  //   3. Upload to STORAGE_BUCKETS.archives
  //   4. Update archive.imageUrl + archive.imagePath

  return NextResponse.json({
    id: archive.id,
    url: `${process.env.NEXT_PUBLIC_APP_URL}/archive/${archive.id}`,
  })
}
