import Link from 'next/link'
import { requireAdmin } from '@/lib/local-auth'
import { TEMPLATES, type Template } from '@/lib/music'

import { listInvitations } from '@/lib/invitations'

export default async function Invitations({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; halaman?: string }> }) {
  const { q, status, halaman } = await searchParams
  const page = Math.min(10000, Math.max(1, Number.parseInt(halaman ?? '1', 10) || 1))
  const term = typeof q === 'string' ? q.trim().slice(0, 80).replace(/[%_\\]/g, '') : ''
  await requireAdmin()
  const selectedStatus = status && ['draft', 'published', 'archived'].includes(status) ? status : ''
  const result = await listInvitations(term, selectedStatus, page).catch(() => null)
  const { data, count } = result ?? { data: [], count: 0 }
  function pageUrl(number: number) {
    return '?' + new URLSearchParams({ q: term, status: selectedStatus, halaman: String(number) }).toString()
  }
  return <div className="stack">
    <header className="page-head"><h1>Undangan</h1></header>
    <Link className="button" href="/admin/undangan/baru">Buat undangan</Link>
    <form className="actions">
      <label>Cari judul<input name="q" defaultValue={term} /></label>
      <label>Status<select name="status" defaultValue={selectedStatus}><option value="">Semua</option>
        <option value="draft">Draf</option><option value="published">Terbit</option><option value="archived">Arsip</option></select></label>
      <button className="secondary">Terapkan</button>
    </form>
    {!result && <p className="error" role="alert">Undangan tidak dapat dimuat.</p>}
    {result && !data?.length && <p className="panel">Tidak ada undangan di halaman ini.</p>}
    {data?.map((item) => <article className="track-row panel" key={item.id}>
      <div><h2>{item.title}</h2><p>{TEMPLATES[item.template as Template].name} · {
        item.status === 'published' ? 'Terbit' : item.status === 'archived' ? 'Arsip' : 'Draf'}</p>
      <small>/{item.slug}</small></div>
      <div className="actions">
        {item.status === 'published' && (
          <>
            <Link className="button secondary" href={'/' + item.slug} target="_blank">Lihat undangan</Link>
            <Link className="button secondary" href={'/' + item.slug + '/sebar'} target="_blank">Alat sebar tamu</Link>
          </>
        )}
        <Link className="button" href={'/admin/undangan/' + item.id}>Sunting</Link>
      </div>
    </article>)}
    <div className="actions">
      {page > 1 && <Link href={pageUrl(page - 1)}>Sebelumnya</Link>}
      {page * 12 < count && <Link href={pageUrl(page + 1)}>Berikutnya</Link>}
    </div>
  </div>
}
