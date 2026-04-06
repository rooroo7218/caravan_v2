import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { caravanId } = await request.json()
  const service = createAdminClient()

  const { data: caravan } = await service
    .from('caravans')
    .select('*')
    .eq('id', caravanId)
    .eq('status', 'active')
    .single()

  if (!caravan) {
    return NextResponse.json({ error: 'Caravan not found or not active' }, { status: 404 })
  }

  const { data: existing } = await service
    .from('archives')
    .select('*')
    .eq('caravan_id', caravanId)
    .single()

  if (existing?.generated_at) {
    return NextResponse.json({ id: existing.id, cached: true })
  }

  let archive = existing
  if (!archive) {
    const { data: created } = await service
      .from('archives')
      .insert({ caravan_id: caravanId, is_public: true })
      .select()
      .single()
    archive = created
  }

  await service
    .from('caravans')
    .update({ status: 'completed', archive_generated_at: new Date().toISOString() })
    .eq('id', caravanId)

  await service
    .from('archives')
    .update({ generated_at: new Date().toISOString() })
    .eq('id', archive.id)

  return NextResponse.json({
    id: archive.id,
    url: `${process.env.NEXT_PUBLIC_APP_URL}/archive/${archive.id}`,
  })
}
