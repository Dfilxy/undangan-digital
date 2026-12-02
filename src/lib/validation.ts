import { z } from 'zod'
import { ANONYMOUS_DETAILS, FONT_PRESETS, type FontPreset } from './invitation-details'
import { normalizeExternalUrl, POSITIONS, TEMPLATES } from './music'

export const slugSchema = z.string().trim().max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Gunakan huruf kecil, angka, dan tanda hubung.')
  .refine((slug) => !['admin', 'api', 'masuk', 'templat'].includes(slug), 'Slug ini sudah dicadangkan.')

function normalizeMapsUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) return null
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed
  try {
    const url = new URL(candidate)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password && url.hostname.includes('.')) {
      url.protocol = 'https:'
      return url.href
    }
  } catch {
    return null
  }
  return null
}

const optionalMapsUrl = z.string().trim().max(2048)
  .transform((value) => (value === '' ? '' : (normalizeMapsUrl(value) ?? value)))
  .refine(
    (value) => value === '' || normalizeMapsUrl(value) !== null,
    'Tautan peta harus berupa URL Google Maps HTTPS yang valid (atau kosongkan).',
  )

export const eventSchema = z.object({
  title: z.string().trim().max(100),
  date: z.string().trim().max(20).refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Format tanggal acara tidak valid.'),
  time: z.string().trim().max(80),
  location: z.string().trim().max(240),
  maps_url: optionalMapsUrl,
})

export const storySchema = z.object({
  title: z.string().trim().max(80),
  date: z.string().trim().max(40),
  description: z.string().trim().max(500),
})

export const giftSchema = z.object({
  bank: z.string().trim().max(80),
  number: z.string().trim().max(80),
  holder: z.string().trim().max(120),
})

export const detailsSchema = z.object({
  font_preset: z.enum(Object.keys(FONT_PRESETS) as [FontPreset, ...FontPreset[]]).default('keraton-klasik'),
  bismillah: z.string().trim().max(160).default(ANONYMOUS_DETAILS.bismillah),
  groom_full_name: z.string().trim().max(150).default(''),
  groom_parents: z.string().trim().max(240).default(''),
  bride_full_name: z.string().trim().max(150).default(''),
  bride_parents: z.string().trim().max(240).default(''),
  events: z.array(eventSchema).max(6).default([]),
  story_subtitle: z.string().trim().max(240).default(''),
  stories: z.array(storySchema).max(8).default([]),
  gift_note: z.string().trim().max(500).default(''),
  gifts: z.array(giftSchema).max(4).default([]),
  closing_text: z.string().trim().max(500).default(''),
  hero_photo_id: z.uuid().nullable().default(null),
  groom_photo_id: z.uuid().nullable().default(null),
  bride_photo_id: z.uuid().nullable().default(null),
  gallery_photo_ids: z.array(z.uuid()).max(12).default([]),
})

export const invitationSchema = z.object({
  slug: slugSchema, title: z.string().trim().min(1).max(150), bride: z.string().trim().min(1).max(100),
  groom: z.string().trim().min(1).max(100), wedding_date: z.iso.date(), greeting: z.string().trim().max(2000),
  venue: z.string().trim().max(240), template: z.enum(Object.keys(TEMPLATES) as [keyof typeof TEMPLATES]),
  status: z.enum(['draft', 'published', 'archived']),
  details: detailsSchema.optional(),
})
export const settingsSchema = z.object({
  music_id: z.uuid().nullable(), enabled: z.boolean(), autoplay: z.boolean(), loop: z.boolean(),
  volume: z.number().int().min(0).max(100), start_time: z.number().min(0).max(86400),
  fade_in: z.boolean(), fade_out: z.boolean(), player_position: z.enum(POSITIONS), show_player: z.boolean(),
}).refine((settings) => !settings.enabled || settings.music_id !== null, 'Pilih lagu untuk mengaktifkan musik.')
export const trackDraftSchema = z.object({
  title: z.string().trim().min(1).max(120), artist: z.string().trim().max(120),
  authorized: z.literal(true), id: z.uuid().optional(),
  source: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('file') }),
    z.object({ kind: z.literal('external'), url: z.string().trim().max(2048)
      .transform((value) => normalizeExternalUrl(value))
      .pipe(z.string().max(2048, 'URL audio terlalu panjang.')), duration: z.number().positive().max(86400).nullable() }),
    z.object({ kind: z.literal('unchanged') }),
  ]),
})
