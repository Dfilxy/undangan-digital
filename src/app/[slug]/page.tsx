import { cache } from 'react'
import { notFound } from 'next/navigation'
import { WeddingInvitation } from '@/components/wedding/invitation'
import { DEFAULT_MUSIC } from '@/lib/music'
import { publishedInvitation, publishedMusic } from '@/lib/invitations'
import { databaseConfigured } from '@/lib/mysql'
import { slugSchema } from '@/lib/validation'

export const dynamic = 'force-dynamic'
const invitationBySlug = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success || !databaseConfigured) return null
  return publishedInvitation(slug)
})

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const data = await invitationBySlug((await params).slug)
  return data
    ? { title: data.title, description: data.greeting || 'Undangan pernikahan ' + data.groom + ' dan ' + data.bride,
      openGraph: { title: data.title, type: 'website' } }
    : { robots: { index: false, follow: false } }
}

export default async function PublicInvitation({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ to?: string | string[] }>
}) {
  const { slug } = await params
  const invitation = await invitationBySlug(slug)
  if (!invitation) notFound()
  const music = await publishedMusic(slug).catch(() => null)
  const guest = (await searchParams).to
  return <WeddingInvitation invitation={invitation} music={music ?? DEFAULT_MUSIC} source={music?.music_id
    ? { url: '/api/music/' + slug, stored: music.stored } : null}
    photoScope={{ slug }}
    guest={typeof guest === 'string' ? guest.trim().slice(0, 100) : undefined} />
}
