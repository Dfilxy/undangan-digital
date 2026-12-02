import { InvitationEditor } from '@/components/editor/invitation-editor'
import { requireAdmin } from '@/lib/local-auth'

import { listTracks } from '@/lib/invitations'

export default async function NewInvitation() {
  await requireAdmin()
  const data = await listTracks().catch(() => null)
  return <div className="stack"><header className="page-head"><h1>Buat undangan</h1></header>
    {!data ? <p className="error" role="alert">Editor belum dapat memuat pustaka musik.</p> : <InvitationEditor initialTracks={data} />}
  </div>
}
