import { notFound } from 'next/navigation'
import { GuestShareTool } from '@/components/wedding/guest-share-tool'
import { publishedInvitation } from '@/lib/invitations'
import { databaseConfigured } from '@/lib/mysql'
import { slugSchema } from '@/lib/validation'

export const metadata = {
  title: 'Alat Sebar Undangan',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

export default async function GuestSharePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  if (!slugSchema.safeParse(slug).success || !databaseConfigured) notFound()
  const invitation = await publishedInvitation(slug)
  if (!invitation) notFound()

  const fallbackOrigin = process.env.NEXT_PUBLIC_SITE_URL || 'https://temuarsa.vercel.app'

  return (
    <GuestShareTool
      slug={invitation.slug}
      title={invitation.title}
      groom={invitation.groom}
      bride={invitation.bride}
      fallbackOrigin={fallbackOrigin}
    />
  )
}
