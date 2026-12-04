import EmergencySnapshotPage from "@/app/emergency/snapshot/[slug]/page"

export const dynamic = "force-dynamic"

export default async function CardSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ id?: string; card?: string }>
}) {
  return <EmergencySnapshotPage params={params} searchParams={searchParams} />
}
