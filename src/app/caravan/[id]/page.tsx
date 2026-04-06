import { redirect } from 'next/navigation'

export default async function CaravanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: caravanId } = await params
  redirect(`/caravan/${caravanId}/map`)
}
