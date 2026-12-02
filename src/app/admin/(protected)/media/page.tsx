import Link from 'next/link'
import { requireAdmin } from '@/lib/local-auth'

export default async function MediaPage() {
  await requireAdmin()
  return (
    <div className="stack">
      <header className="page-head"><h1>Pustaka media</h1></header>
      <article className="panel stack">
        <h2>Musik latar</h2>
        <p>Kelola unggahan dan tautan audio untuk semua undangan.</p>
        <Link className="button" href="/admin/musik">Buka pustaka musik</Link>
      </article>
      <article className="panel stack">
        <h2>Foto sampul, mempelai &amp; galeri</h2>
        <p>
          Unggah foto langsung dari tab <strong>Foto &amp; Galeri</strong> di dalam penyunting undangan.
          Semua foto disimpan secara privat di luar web root dan hanya tampil pada undangan yang diterbitkan.
        </p>
        <Link className="button secondary" href="/admin/undangan">Kelola undangan</Link>
      </article>
    </div>
  )
}
