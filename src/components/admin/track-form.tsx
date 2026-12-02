'use client'

import { useRef, useState, type FormEvent } from 'react'
import { saveTrack } from '@/app/admin/actions'
import { AUDIO_FORMATS, MAX_AUDIO_BYTES, normalizeExternalUrl, type Track } from '@/lib/music'

function uploadTrack(fields: FormData, onProgress: (percent: number) => void) {
  const file = fields.get('file')
  if (!(file instanceof File) || !Object.hasOwn(AUDIO_FORMATS, file.name.split('.').pop()?.toLowerCase() ?? '')
    || !file.size || file.size > MAX_AUDIO_BYTES) {
    throw new Error('Pilih MP3, WAV, M4A, atau OGG berukuran maksimal 15 MB.')
  }
  return new Promise<Awaited<ReturnType<typeof saveTrack>>>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', '/api/admin/music/upload')
    request.responseType = 'json'
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.floor(event.loaded / event.total * 100))
    }
    request.onload = () => resolve(request.response ?? { error: 'Unggahan gagal diproses.' })
    request.onerror = () => reject(new Error('Unggahan terputus. Periksa koneksi dan coba kembali.'))
    request.send(fields)
  })
}

export function TrackForm({ track, onSaved, onClose }: {
  track?: Track; onSaved: (track: Track, warning?: string) => void; onClose: () => void
}) {
  const [kind, setKind] = useState(track ? 'unchanged' : 'file')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [url, setUrl] = useState(track?.external_url ?? '')
  const [preview, setPreview] = useState('')
  const previewRef = useRef<HTMLAudioElement>(null)
  const pending = useRef(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const fields = new FormData(event.currentTarget)
    setError('')
    pending.current = true
    setBusy(true)
    try {
      const duration = preview === normalizeExternalUrl(url) ? previewRef.current?.duration : undefined
      const source = kind === 'external'
        ? { kind, url, duration: duration && Number.isFinite(duration) && duration <= 86400 ? duration : null }
        : { kind: 'unchanged' }
      if (track) fields.set('id', track.id)
      if (kind === 'file') setProgress(0)
      const result = kind === 'file' ? await uploadTrack(fields, setProgress)
        : await saveTrack({ id: track?.id, title: fields.get('title'), artist: fields.get('artist'),
            authorized: fields.has('authorized'), source })
      if (!result.track) throw new Error(result.error)
      onSaved(result.track, result.warning)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Lagu tidak dapat disimpan.')
    } finally {
      setBusy(false)
      setProgress(null)
      pending.current = false
    }
  }

  return <form className="panel stack" onSubmit={submit}>
    <h2>{track ? 'Sunting lagu' : 'Tambahkan lagu'}</h2>
    <fieldset className="stack" disabled={busy}>
      <div className="field-grid">
        <label>Judul<input name="title" required maxLength={120} defaultValue={track?.title} /></label>
        <label>Artis<input name="artist" maxLength={120} defaultValue={track?.artist} /></label>
      </div>
      <label>Sumber audio<select value={kind} onChange={(event) => setKind(event.target.value)}>
        {track && <option value="unchanged">Pertahankan sumber saat ini</option>}
        <option value="file">{track ? 'Ganti dengan berkas' : 'Unggah berkas'}</option>
        <option value="external">Gunakan URL audio HTTPS</option>
      </select></label>
      {kind === 'file' && <label>Berkas audio<input name="file" type="file" accept=".mp3,.wav,.m4a,.ogg" required />
        <small>MP3, WAV, M4A, atau OGG. Maksimal 15 MB.</small></label>}
      {kind === 'external' && <>
        <label>URL audio langsung<input type="url" value={url} required maxLength={2048} onChange={(event) => {
          setUrl(event.target.value); setPreview('')
        }} placeholder="https://audio.example.com/lagu.mp3" /></label>
        <button type="button" className="secondary" onClick={() => {
          const checked = normalizeExternalUrl(url)
          if (checked) { setError(''); setPreview(checked) }
          else setError('Masukkan URL audio HTTPS yang valid.')
        }}>Muat pratinjau URL</button>
        {preview && <audio ref={previewRef} controls preload="metadata" src={preview}
          onError={() => setError('URL ini tidak dapat memuat audio di peramban Anda.')} />}
      </>}
      <label className="check"><input key={kind} name="authorized" type="checkbox" required defaultChecked={!!track && kind === 'unchanged'} />
        Saya memiliki izin untuk menggunakan audio ini pada undangan.</label>
      <div className="actions"><button>{track ? 'Simpan lagu' : 'Tambah ke pustaka'}</button>
        <button className="secondary" type="button" onClick={onClose}>Batal</button></div>
    </fieldset>
    {progress !== null && <label>{progress === 100 ? 'Memeriksa audio…' : 'Mengunggah audio…'}<progress value={progress} max={100} /></label>}
    {error && <p className="error" role="alert">{error}</p>}
  </form>
}
