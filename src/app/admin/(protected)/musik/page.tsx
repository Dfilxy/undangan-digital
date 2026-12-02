import { MusicLibrary } from '@/components/admin/music-library'
import { requireAdmin } from '@/lib/local-auth'

import { listTracks, trackUsage } from '@/lib/invitations'

export default async function MusicPage() {
  await requireAdmin()
  const result = await Promise.all([listTracks(), trackUsage()]).catch(() => null)
  const usage: Record<string, { id: string; title: string }[]> = {}
  for (const item of result?.[1] ?? []) {
    (usage[item.music_id] ??= []).push({ id: item.id, title: item.title })
  }
  return <div className="stack">
    <header className="page-head"><p className="eyebrow">Pustaka media</p><h1>Pustaka musik</h1>
      <p>Gunakan satu lagu di beberapa undangan atau pilih lagu berbeda untuk setiap pasangan.</p>
    </header>
    {!result
      ? <p className="error" role="alert">Pustaka musik tidak dapat dimuat. Coba muat ulang halaman.</p>
      : <MusicLibrary initial={result[0]} usage={usage} />}
  </div>
}
