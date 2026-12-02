import { notFound } from 'next/navigation'
import { z } from 'zod'
import { InvitationEditor } from '@/components/editor/invitation-editor'
import { requireAdmin } from '@/lib/local-auth'

import { findInvitation, invitationSettings, listTracks } from '@/lib/invitations'

export default async function EditInvitation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  await requireAdmin()
  const result = await Promise.all([findInvitation(id), invitationSettings(id), listTracks()]).catch(() => null)
  if (!result) return <p className="error" role="alert">Editor tidak dapat dimuat. Coba muat ulang halaman.</p>
  const [invitation, music, tracks] = result
  if (!invitation) notFound()
  return <div className="stack"><header className="page-head"><p className="eyebrow">Penyunting undangan</p><h1>{invitation.title}</h1></header>
    <InvitationEditor original={invitation} settings={music} initialTracks={tracks} />
  </div>
}
