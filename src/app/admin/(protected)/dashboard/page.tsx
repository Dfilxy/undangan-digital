import Link from 'next/link'
import { requireAdmin } from '@/lib/local-auth'
import { dashboardCounts } from '@/lib/invitations'

export default async function DashboardPage() {
  await requireAdmin()
  const counts = await dashboardCounts().catch(() => null)
  return (
    <div className="stack">
      <header className="page-head">
        <p className="eyebrow">Superadmin</p>
        <h1>Ringkasan studio</h1>
      </header>
      <div className="stats">
        {[
          ['Undangan', counts?.invitations],
          ['Undangan terbit', counts?.published],
          ['Lagu di pustaka', counts?.music],
          ['Foto diunggah', counts?.photos],
        ].map(([label, count]) => (
          <article className="panel" key={label}>
            <p>{label}</p>
            <strong>{count ?? '—'}</strong>
          </article>
        ))}
      </div>
      <div className="actions">
        <Link className="button" href="/admin/undangan/baru">Buat undangan</Link>
        <Link className="button secondary" href="/admin/musik">Kelola musik</Link>
      </div>
    </div>
  )
}
