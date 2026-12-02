import type { InvitationDetails } from './invitation-details'

export const MAX_AUDIO_BYTES = 15 * 1024 * 1024
export const AUDIO_FORMATS = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg' } as const
export const POSITIONS = ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as const
export const POSITION_LABELS = ['Kanan bawah', 'Kiri bawah', 'Kanan atas', 'Kiri atas']
export const ACTIVE_TEMPLATE = 'javanese-heritage' as const
export const TEMPLATES = {
  'royal-elegance': { name: 'Royal Elegance', detail: 'Hitam, emas sampanye, dan tipografi klasik' },
  'modern-romance': { name: 'Modern Romance', detail: 'Komposisi editorial dengan palet hangat' },
  'javanese-heritage': { name: 'Javanese Heritage', detail: 'Gebyok ukir, ornamen gunungan emas, batik kawung, dan nuansa keraton Jawa yang mewah' },
} as const
export const FEATURED_TEMPLATES = {
  'javanese-heritage': TEMPLATES['javanese-heritage'],
} as const
export type Template = keyof typeof TEMPLATES
export type InvitationInput = {
  slug: string; title: string; bride: string; groom: string; wedding_date: string
  greeting: string; venue: string; template: Template; status: 'draft' | 'published' | 'archived'
  details?: InvitationDetails
}
export type Invitation = InvitationInput & { id: string; details: InvitationDetails; created_at: string; updated_at: string }
export type MusicSettings = {
  music_id: string | null; enabled: boolean; autoplay: boolean; loop: boolean; volume: number
  start_time: number; fade_in: boolean; fade_out: boolean; player_position: typeof POSITIONS[number]
  show_player: boolean
}
export type Track = {
  id: string; title: string; artist: string; storage_path: string | null; external_url: string | null
  mime_type: string | null; duration_seconds: number | null; file_size: number | null
  created_at: string; updated_at: string
}
export const DEFAULT_MUSIC: MusicSettings = {
  music_id: null, enabled: false, autoplay: true, loop: true, volume: 65, start_time: 0,
  fade_in: true, fade_out: true, player_position: 'bottom-right', show_player: true,
}
export function normalizeExternalUrl(input: string) {
  try {
    const url = new URL(input)
    if (url.protocol === 'https:' && !url.username && !url.password && !url.hash && url.hostname.includes('.')) {
      return url.href
    }
  } catch {
    return null
  }
  return null
}
export function detectAudio(bytes: Uint8Array) {
  const tag = (offset: number, length: number) => String.fromCharCode(...bytes.subarray(offset, offset + length))
  if (tag(0, 4) === 'RIFF' && tag(8, 4) === 'WAVE') return AUDIO_FORMATS.wav
  if (tag(0, 4) === 'OggS') return AUDIO_FORMATS.ogg
  if (tag(4, 4) === 'ftyp') return AUDIO_FORMATS.m4a
  if (tag(0, 3) === 'ID3' || (bytes.length > 4 && bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0)) {
    return AUDIO_FORMATS.mp3
  }
  return null
}
export function playbackOffset(start: number, duration: number) {
  return Number.isFinite(duration) && start >= duration ? 0 : start
}
export function durationLabel(seconds: number | null) {
  if (seconds === null) return '—'
  const whole = Math.floor(seconds)
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0')
}
