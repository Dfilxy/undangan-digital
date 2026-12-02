import { detectAudio, MAX_AUDIO_BYTES } from './music'

export async function inspectAudio(file: Blob) {
  if (file.size < 1 || file.size > MAX_AUDIO_BYTES) throw new Error('Ukuran berkas harus di antara 1 byte dan 15 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const mime = detectAudio(bytes)
  if (!mime) throw new Error('Format audio harus MP3, WAV, M4A, atau OGG.')
  try {
    const { parseBuffer } = await import('music-metadata')
    const { format } = await parseBuffer(bytes, { mimeType: mime, size: file.size }, { duration: true, skipCovers: true })
    const duration = Math.round((format.duration ?? 0) * 1000) / 1000
    if (format.hasVideo || !format.codec || !format.numberOfChannels || !Number.isFinite(duration) || duration <= 0 || duration > 86400) {
      throw new Error('Invalid audio metadata')
    }
    return { bytes, mime, duration }
  } catch {
    throw new Error('Berkas tidak berisi audio yang dapat dibaca atau durasinya melebihi 24 jam.')
  }
}

