import 'server-only'
import { createReadStream } from 'node:fs'
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Readable } from 'node:stream'
import { z } from 'zod'
import { detectImage, MAX_PHOTO_BYTES, type PhotoAsset } from './invitation-details'
import { photoDirectory as directory } from './local-data'
import { execute } from './mysql'

function photoPath(id: string) {
  if (!z.uuid().safeParse(id).success) throw new Error('Lokasi foto tidak valid.')
  return resolve(directory, id)
}

export async function storePhoto(file: Blob, altText = ''): Promise<PhotoAsset> {
  if (file.size < 1 || file.size > MAX_PHOTO_BYTES) {
    throw new Error('Ukuran foto harus di antara 1 byte dan 8 MB.')
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const mime = detectImage(bytes)
  if (!mime) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.')
  }
  const id = crypto.randomUUID()
  const storageId = crypto.randomUUID()
  const alt = altText.trim().slice(0, 160)
  await mkdir(directory, { recursive: true })
  await writeFile(photoPath(storageId), bytes, { flag: 'wx' })
  try {
    await execute(
      'INSERT INTO photo_library (id, storage_path, mime_type, file_size, alt_text) VALUES (?, ?, ?, ?, ?)',
      [id, storageId, mime, file.size, alt],
    )
  } catch (error) {
    await removePhotoFile(storageId)
    throw error
  }
  return {
    id,
    storage_path: storageId,
    mime_type: mime,
    file_size: file.size,
    alt_text: alt,
    created_at: new Date().toISOString(),
  }
}

export async function removePhotoFile(storageId: string) {
  try {
    await unlink(photoPath(storageId))
    return true
  } catch (error) {
    return error instanceof Error && 'code' in error && error.code === 'ENOENT'
  }
}

export async function servePhoto(photo: PhotoAsset | undefined, request: Request, isPublic: boolean) {
  const headers = new Headers({
    'Cache-Control': isPublic ? 'public, max-age=3600, stale-while-revalidate=86400' : 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  if (!photo?.storage_path || !photo.mime_type) {
    return new Response(null, { status: 404, headers })
  }
  const path = photoPath(photo.storage_path)
  const file = await stat(path).catch(() => null)
  if (!file?.isFile() || !file.size) {
    return new Response(null, { status: 404, headers })
  }
  headers.set('Content-Type', photo.mime_type)
  headers.set('Content-Length', String(file.size))
  const body = request.method === 'HEAD'
    ? null
    : Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>
  return new Response(body, { status: 200, headers })
}
