'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { adminSession } from '@/lib/local-auth'
import { removeAudio, storeAudio } from '@/lib/music-server'
import { findTrack, persistInvitation, removeInvitation } from '@/lib/invitations'
import { database, errorCode } from '@/lib/mysql'
import { type Track } from '@/lib/music'
import { invitationSchema, settingsSchema, trackDraftSchema } from '@/lib/validation'

export async function saveTrack(input: unknown, file?: File): Promise<{ track?: Track; error?: string; warning?: string }> {
  if (!await adminSession()) return { error: 'Sesi berakhir. Silakan masuk kembali.' }
  const parsed = trackDraftSchema.safeParse(input)
  if (!parsed.success) return { error: 'Periksa judul, sumber audio HTTPS, dan izin penggunaan.' }
  const { id, title, artist, source } = parsed.data
  let media: Awaited<ReturnType<typeof storeAudio>> | undefined
  let previousPath: string | null = null
  let writeAttempted = false
  let commitAttempted = false
  const savedId = id ?? crypto.randomUUID()
  if (source.kind === 'file') {
    if (!file) return { error: 'Pilih berkas audio.' }
    try { media = await storeAudio(file) }
    catch (error) { return { error: error instanceof Error ? error.message : 'Audio gagal disimpan.' } }
  } else if (source.kind === 'unchanged' && !id) return { error: 'Pilih berkas atau masukkan URL audio.' }
  try {
    const sql = await database().getConnection()
    try {
      await sql.beginTransaction()
      if (id) {
        const [result] = await sql.execute('SELECT storage_path FROM music_library WHERE id=? FOR UPDATE', [id])
        const old = (result as Pick<Track, 'storage_path'>[])[0]
        if (!old) throw new Error('Lagu tidak dapat ditemukan.')
        if (source.kind !== 'unchanged') previousPath = old.storage_path
      }
      const values = source.kind === 'external'
        ? [null, source.url, null, source.duration, null]
        : media ? [media.storage_path, null, media.mime_type, media.duration_seconds, media.file_size] : null
      writeAttempted = true
      if (id && values) {
        await sql.execute('UPDATE music_library SET title=?,artist=?,storage_path=?,external_url=?,mime_type=?,duration_seconds=?,file_size=? WHERE id=?', [title, artist, ...values, id])
      } else if (id) {
        await sql.execute('UPDATE music_library SET title=?,artist=? WHERE id=?', [title, artist, id])
      } else if (values) {
        await sql.execute('INSERT INTO music_library (title,artist,storage_path,external_url,mime_type,duration_seconds,file_size,id) VALUES (?,?,?,?,?,?,?,?)', [title, artist, ...values, savedId])
      }
      commitAttempted = true
      await sql.commit()
    } catch (error) {
      await sql.rollback()
      throw error
    } finally { sql.release() }
  } catch (error) {
    if (media && !commitAttempted) await removeAudio(media.storage_path)
    return { error: !writeAttempted && error instanceof Error && error.message === 'Lagu tidak dapat ditemukan.'
      ? error.message : 'Lagu gagal disimpan. Muat ulang pustaka dan coba lagi.' }
  }
  const cleanup = previousPath ? await removeAudio(previousPath) : true
  revalidatePath('/admin', 'layout')
  return { track: await findTrack(savedId), warning: cleanup ? undefined : 'Lagu tersimpan. Berkas lama belum dapat dibersihkan.' }
}

export async function deleteTrack(id: string) {
  if (!await adminSession()) return { error: 'Sesi berakhir. Silakan masuk kembali.' }
  if (!z.uuid().safeParse(id).success) return { error: 'ID lagu tidak valid.' }
  const sql = await database().getConnection()
  let path: string | null = null
  try {
    await sql.beginTransaction()
    const [data] = await sql.execute('SELECT storage_path FROM music_library WHERE id=? FOR UPDATE', [id])
    const track = (data as Pick<Track, 'storage_path'>[])[0]
    if (!track) { await sql.rollback(); return { error: 'Lagu tidak ditemukan.' } }
    path = track.storage_path
    await sql.execute('DELETE FROM music_library WHERE id=?', [id])
    await sql.commit()
  } catch (error) {
    await sql.rollback()
    return { error: errorCode(error) === 'ER_ROW_IS_REFERENCED_2'
      ? 'Lagu masih terhubung dengan undangan. Ganti atau lepas lagu terlebih dahulu.'
      : 'Lagu tidak dapat dihapus.' }
  } finally { sql.release() }
  const cleanup = path ? await removeAudio(path) : true
  revalidatePath('/admin', 'layout')
  return { warning: cleanup ? undefined : 'Lagu dihapus. Berkas lokal belum dapat dibersihkan.' }
}

function describeInvitationIssue(error: z.ZodError): string {
  const issue = error.issues[0]
  if (!issue) return 'Periksa kembali isian undangan Anda.'
  const path = issue.path.map(String)
  if (path[0] === 'slug') return `Slug URL publik (Langkah 1): ${issue.message}`
  if (path[0] === 'title') return 'Judul undangan (Langkah 1) wajib diisi (maks. 150 karakter).'
  if (path[0] === 'wedding_date') return 'Tanggal pernikahan utama (Langkah 1) wajib dipilih dengan format tanggal yang valid.'
  if (path[0] === 'groom') return 'Nama panggilan mempelai pria (Langkah 2) wajib diisi.'
  if (path[0] === 'bride') return 'Nama panggilan mempelai wanita (Langkah 2) wajib diisi.'
  if (path[0] === 'details' && path[1] === 'events') {
    const idx = Number(path[2]) + 1
    const field = path[3]
    if (field === 'maps_url') return `Tautan Google Maps pada Acara ${idx} (Langkah 4) tidak valid. Masukkan tautan HTTPS atau kosongkan.`
    if (field === 'date') return `Format tanggal pada Acara ${idx} (Langkah 4) tidak valid.`
    return `Periksa data pada Acara ${idx} (Langkah 4): ${issue.message}`
  }
  if (path[0] === 'details' && path[1] === 'stories') {
    const idx = Number(path[2]) + 1
    return `Periksa teks pada Kisah ${idx} (Langkah 4): melebihi batas karakter.`
  }
  if (path[0] === 'details' && path[1] === 'gifts') {
    const idx = Number(path[2]) + 1
    return `Periksa data pada Rekening ${idx} (Langkah 4): melebihi batas karakter.`
  }
  return `Periksa kolom "${path.join('.') || 'undangan'}": ${issue.message}`
}

export async function saveInvitation(id: string | null, input: unknown, settings: unknown) {
  if (!await adminSession()) return { error: 'Sesi berakhir. Silakan masuk kembali.' }
  if (!z.uuid().nullable().safeParse(id).success) return { error: 'ID undangan tidak valid.' }
  const content = invitationSchema.safeParse(input)
  const music = settingsSchema.safeParse(settings)
  if (!content.success) {
    return { error: describeInvitationIssue(content.error) }
  }
  if (!music.success) {
    return { error: music.error.issues[0]?.message || 'Periksa pilihan lagu, volume, dan detik mulai (Langkah 5).' }
  }
  try {
    const saved = await persistInvitation(id, content.data, music.data)
    revalidatePath('/admin', 'layout')
    return { id: saved }
  } catch (error) {
    if (errorCode(error) === 'ER_DUP_ENTRY') return { error: 'Slug telah dipakai oleh undangan lain.' }
    if (!errorCode(error) && error instanceof Error && ['Undangan tidak ditemukan.', 'Lagu yang dipilih sudah tidak tersedia.', 'Detik mulai harus sebelum akhir lagu.'].includes(error.message)) {
      return { error: error.message }
    }
    return { error: 'Undangan tidak dapat disimpan. Coba lagi.' }
  }
}
export async function deleteInvitation(id: string) {
  if (!await adminSession() || !z.uuid().safeParse(id).success) return { error: 'Undangan tidak dapat dihapus.' }
  try {
    await removeInvitation(id)
    revalidatePath('/admin', 'layout')
    return {}
  } catch { return { error: 'Undangan tidak dapat dihapus.' } }
}
