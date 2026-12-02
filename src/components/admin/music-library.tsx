'use client'

import { useState } from 'react'
import { deleteTrack } from '@/app/admin/actions'
import { durationLabel, type Track } from '@/lib/music'
import { TrackForm } from './track-form'

export function MusicLibrary({ initial, usage }: {
  initial: Track[]; usage: Record<string, { id: string; title: string }[]>
}) {
  const [tracks, setTracks] = useState(initial)
  const [editing, setEditing] = useState<Track | 'new' | null>(null)
  const [preview, setPreview] = useState<Track | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const visible = tracks.filter((track) => (track.title + ' ' + track.artist).toLowerCase().includes(search.trim().toLowerCase())
    && (filter === 'all' || (filter === 'external' ? !!track.external_url : track.mime_type === filter)))

  async function remove(track: Track) {
    if (!window.confirm('Hapus lagu “' + track.title + '” dari pustaka?')) return
    setBusy(true)
    try {
      const result = await deleteTrack(track.id)
      if (result.error) setMessage(result.error)
      else {
        setTracks((items) => items.filter((item) => item.id !== track.id))
        if (preview?.id === track.id) setPreview(null)
        setMessage(result.warning ?? 'Lagu dihapus.')
      }
    } catch {
      setMessage('Lagu tidak dapat dihapus. Coba lagi.')
    } finally { setBusy(false) }
  }

  return <div className="stack">
    <div className="actions">
      <label>Cari lagu<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Judul atau artis" /></label>
      <label>Format<select value={filter} onChange={(event) => setFilter(event.target.value)}>
        <option value="all">Semua format</option><option value="audio/mpeg">MP3</option><option value="audio/wav">WAV</option>
        <option value="audio/mp4">M4A</option><option value="audio/ogg">OGG</option><option value="external">URL eksternal</option>
      </select></label>
      <button type="button" onClick={() => { setPreview(null); setEditing('new') }}>Tambah lagu</button>
    </div>
    {message && <p role="status">{message}</p>}
    {editing && <TrackForm key={editing === 'new' ? 'new' : editing.id} track={editing === 'new' ? undefined : editing}
      onClose={() => setEditing(null)} onSaved={(track, warning) => {
        setTracks((items) => [track, ...items.filter((item) => item.id !== track.id)])
        setEditing(null)
        setMessage(warning ?? 'Lagu tersimpan.')
      }} />}
    {preview && <div className="panel stack"><strong>{preview.title}</strong>
      <audio key={preview.id} controls preload="metadata" src={'/api/admin/music/' + preview.id + '?v=' + encodeURIComponent(preview.updated_at)}
        onError={() => setMessage('Audio tidak dapat diputar di peramban ini.')} />
      <button type="button" className="secondary" onClick={() => setPreview(null)}>Tutup pratinjau audio</button>
    </div>}
    {visible.length === 0 && <p className="panel">Tidak ada lagu yang cocok.</p>}
    {visible.map((track) => <article className="track-row panel" key={track.id}>
      <div><h2>{track.title}</h2><p>{track.artist || 'Artis tidak dicantumkan'}</p>
        <small>{durationLabel(track.duration_seconds)} · {track.file_size === null ? 'URL eksternal' : (track.file_size / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' MB'}</small>
        {usage[track.id]?.length > 0 && <p className="usage">Dipakai oleh {usage[track.id].map((item, index) =>
          <span key={item.id}>{index > 0 && ', '}<a href={'/admin/undangan/' + item.id}>{item.title}</a></span>)}</p>}
      </div>
      <div className="actions">
        <button type="button" className="secondary" onClick={() => { setEditing(null); setPreview(track) }}>Pratinjau</button>
        <button type="button" className="secondary" onClick={() => { setPreview(null); setEditing(track) }}>Sunting / ganti</button>
        <button type="button" className="danger" disabled={busy || !!usage[track.id]?.length} onClick={() => remove(track)}>Hapus</button>
      </div>
    </article>)}
  </div>
}
