import 'server-only'
import { createReadStream } from 'node:fs'
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Readable } from 'node:stream'
import { z } from 'zod'
import { inspectAudio } from './audio-inspection'
import { normalizeExternalUrl, type Track } from './music'

import { musicDirectory as directory } from './local-data'
function trackPath(id: string) {
  if (!z.uuid().safeParse(id).success) throw new Error('Lokasi audio tidak valid.')
  return resolve(directory, id)
}
export async function storeAudio(file: Blob) {
  const audio = await inspectAudio(file)
  const id = crypto.randomUUID()
  await mkdir(directory, { recursive: true })
  await writeFile(trackPath(id), audio.bytes, { flag: 'wx' })
  return { storage_path: id, external_url: null, mime_type: audio.mime, duration_seconds: audio.duration, file_size: file.size }
}
export async function removeAudio(id: string) {
  try { await unlink(trackPath(id)); return true }
  catch (error) { return error instanceof Error && 'code' in error && error.code === 'ENOENT' }
}
export async function serveAudio(track: Track | undefined, request: Request) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' })
  const external = track?.external_url && normalizeExternalUrl(track.external_url)
  if (external) {
    headers.set('Location', external)
    return new Response(null, { status: 307, headers })
  }
  if (!track?.storage_path || !track.mime_type) return new Response(null, { status: 404, headers })
  const path = trackPath(track.storage_path)
  const file = await stat(path).catch(() => null)
  if (!file?.isFile() || !file.size) return new Response(null, { status: 404, headers })
  const range = request.headers.get('range')
  let start = 0
  let end = file.size - 1
  headers.set('Accept-Ranges', 'bytes')
  headers.set('Content-Type', track.mime_type)
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (match?.[1]) {
      start = Number(match[1])
      if (match[2]) end = Math.min(end, Number(match[2]))
    } else if (match?.[2]) {
      start = Math.max(0, file.size - Number(match[2]))
    }
    if (!match || (!match[1] && !match[2]) || start > end) {
      headers.set('Content-Range', 'bytes */' + file.size)
      return new Response(null, { status: 416, headers })
    }
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + file.size)
  }
  headers.set('Content-Length', String(end - start + 1))
  const body = request.method === 'HEAD' ? null
    : Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream<Uint8Array>
  return new Response(body, { status: range ? 206 : 200, headers })
}
