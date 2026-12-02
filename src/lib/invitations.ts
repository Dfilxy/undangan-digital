import 'server-only'
import { randomUUID } from 'node:crypto'
import { database, execute, first, rows } from './mysql'
import { ANONYMOUS_DETAILS, extractReferencedPhotoIds, normalizeDetails, type PhotoAsset } from './invitation-details'
import type { Invitation, InvitationInput, MusicSettings, Track } from './music'

type MusicRow = MusicSettings & { is_stored?: number }
type RawInvitation = Omit<Invitation, 'details'> & { details?: unknown }
const booleanSettings = ['enabled','autoplay','loop','fade_in','fade_out','show_player'] as const
function settingsFromRow(row: MusicRow) {
  for (const field of booleanSettings) row[field] = Boolean(row[field])
  return row
}
function invitationFromRow(row: RawInvitation | undefined): Invitation | undefined {
  if (!row) return undefined
  return { ...row, details: normalizeDetails(row.details) }
}
export const listTracks = () => rows<Track>('SELECT * FROM music_library ORDER BY title, id')
export const findTrack = (id: string) => first<Track>('SELECT * FROM music_library WHERE id=?', [id])
export const listPhotos = () => rows<PhotoAsset>('SELECT * FROM photo_library ORDER BY created_at DESC, id')
export const findPhoto = (id: string) => first<PhotoAsset>('SELECT * FROM photo_library WHERE id=?', [id])
export const trackUsage = () => rows<{ music_id: string; id: string; title: string }>(
  'SELECT s.music_id,i.id,i.title FROM invitation_music_settings s JOIN invitations i ON i.id=s.invitation_id WHERE s.music_id IS NOT NULL')
export const findInvitation = async (id: string) => invitationFromRow(
  await first<RawInvitation>('SELECT * FROM invitations WHERE id=?', [id]))
export const publishedInvitation = async (slug: string) => invitationFromRow(
  await first<RawInvitation>("SELECT * FROM invitations WHERE slug=? AND status='published'", [slug]))
export async function invitationSettings(id: string) {
  const data = await first<MusicRow>('SELECT * FROM invitation_music_settings WHERE invitation_id=?', [id])
  return data && settingsFromRow(data)
}
const publishedJoin = " FROM invitations i JOIN invitation_music_settings s ON s.invitation_id=i.id JOIN music_library m ON m.id=s.music_id WHERE i.slug=? AND i.status='published' AND s.enabled=TRUE"
export async function publishedMusic(slug: string) {
  const data = await first<MusicRow>('SELECT s.*, m.storage_path IS NOT NULL AS is_stored' + publishedJoin, [slug])
  return data ? { ...settingsFromRow(data), stored: Boolean(data.is_stored) } : null
}
export const publishedTrack = (slug: string) => first<Track>('SELECT m.*' + publishedJoin, [slug])
export async function publishedPhoto(slug: string, photoId: string) {
  const invitation = await publishedInvitation(slug)
  if (!invitation) return undefined
  const referenced = extractReferencedPhotoIds(invitation.details)
  if (!referenced.has(photoId)) return undefined
  return findPhoto(photoId)
}
export async function listInvitations(term: string, status: string, page: number) {
  const filter = 'WHERE (? = \'\' OR LOCATE(?,title)>0) AND (? = \'\' OR status=?)'
  const args = [term, term, status, status]
  const [rawData, count] = await Promise.all([
    rows<RawInvitation>('SELECT * FROM invitations ' + filter + ' ORDER BY updated_at DESC, id LIMIT ? OFFSET ?', [...args, 12, (page - 1) * 12]),
    first<{ total: number }>('SELECT COUNT(*) AS total FROM invitations ' + filter, args),
  ])
  return { data: rawData.map((row) => ({ ...row, details: normalizeDetails(row.details) })), count: count?.total ?? 0 }
}
export async function dashboardCounts() {
  return first<{ invitations: number; published: number; music: number; photos: number }>(
    "SELECT (SELECT COUNT(*) FROM invitations) AS invitations, (SELECT COUNT(*) FROM invitations WHERE status='published') AS published, (SELECT COUNT(*) FROM music_library) AS music, (SELECT COUNT(*) FROM photo_library) AS photos")
}
export async function persistInvitation(id: string | null, content: InvitationInput, music: MusicSettings) {
  const sql = await database().getConnection()
  const savedId = id ?? randomUUID()
  const { slug, title, bride, groom, wedding_date, greeting, venue, template, status } = content
  const detailsJson = JSON.stringify(content.details ?? ANONYMOUS_DETAILS)
  const contentValues = [slug, title, bride, groom, wedding_date, greeting, venue, template, status, detailsJson, savedId]
  const { music_id, enabled, autoplay, loop, volume, start_time, fade_in, fade_out, player_position, show_player } = music
  const musicValues = [music_id, enabled, autoplay, loop, volume, start_time, fade_in, fade_out, player_position, show_player]
  try {
    await sql.beginTransaction()
    if (music_id) {
      const [result] = await sql.execute('SELECT duration_seconds FROM music_library WHERE id=? FOR SHARE', [music_id])
      const track = (result as Pick<Track, 'duration_seconds'>[])[0]
      if (!track) throw new Error('Lagu yang dipilih sudah tidak tersedia.')
      if (track.duration_seconds !== null && start_time >= track.duration_seconds) throw new Error('Detik mulai harus sebelum akhir lagu.')
    }
    if (id) {
      const [result] = await sql.execute('SELECT id FROM invitations WHERE id=? FOR UPDATE', [id])
      if (!(result as Invitation[]).length) throw new Error('Undangan tidak ditemukan.')
      await sql.execute('UPDATE invitations SET slug=?,title=?,bride=?,groom=?,wedding_date=?,greeting=?,venue=?,template=?,status=?,details=? WHERE id=?', contentValues)
    } else {
      await sql.execute('INSERT INTO invitations (slug,title,bride,groom,wedding_date,greeting,venue,template,status,details,id) VALUES (?,?,?,?,?,?,?,?,?,?,?)', contentValues)
    }
    await sql.execute(
      'INSERT INTO invitation_music_settings (id,invitation_id,music_id,enabled,autoplay,`loop`,volume,start_time,fade_in,fade_out,player_position,show_player) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) AS incoming ON DUPLICATE KEY UPDATE music_id=incoming.music_id,enabled=incoming.enabled,autoplay=incoming.autoplay,`loop`=incoming.`loop`,volume=incoming.volume,start_time=incoming.start_time,fade_in=incoming.fade_in,fade_out=incoming.fade_out,player_position=incoming.player_position,show_player=incoming.show_player',
      [randomUUID(), savedId, ...musicValues])
    await sql.commit()
    return savedId
  } catch (error) {
    await sql.rollback()
    throw error
  } finally {
    sql.release()
  }
}
export const removeInvitation = (id: string) => execute('DELETE FROM invitations WHERE id=?', [id])
