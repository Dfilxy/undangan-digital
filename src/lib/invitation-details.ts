export const MAX_PHOTO_BYTES = 8 * 1024 * 1024
export const PHOTO_FORMATS = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
} as const

export const DEFAULT_COUPLE_PHOTO = '/wedding/javanese-couple.webp'
export const DEFAULT_AMBIENT_AUDIO = '/wedding/javanese-ambient.wav'

export const FONT_PRESETS = {
  'keraton-klasik': {
    name: 'Keraton Klasik',
    vibe: 'Kaligrafi anggun & serif klasik',
    sample: 'Pinyon Script · Playfair',
    script: "'Pinyon Script', Georgia, serif",
    heading: "'Playfair Display', Georgia, serif",
    body: "'Poppins', system-ui, sans-serif",
  },
  'royal-majestic': {
    name: 'Royal Majestic',
    vibe: 'Tipografi kerajaan megah & berwibawa',
    sample: 'Cinzel · Cormorant',
    script: "'Cinzel', Georgia, serif",
    heading: "'Cinzel', Georgia, serif",
    body: "'Cormorant Garamond', Georgia, serif",
  },
  'romantic-script': {
    name: 'Romantis Kaligrafi',
    vibe: 'Goresan kaligrafi halus & modern',
    sample: 'Great Vibes · Cormorant',
    script: "'Great Vibes', Georgia, serif",
    heading: "'Cormorant Garamond', Georgia, serif",
    body: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  'puitis-klasik': {
    name: 'Puitis Klasik',
    vibe: 'Hangat, artistik, dan nyaman dibaca',
    sample: 'Alex Brush · Lora',
    script: "'Alex Brush', Georgia, serif",
    heading: "'Lora', Georgia, serif",
    body: "'Lora', Georgia, serif",
  },
  'editorial-modern': {
    name: 'Editorial Modern',
    vibe: 'Minimalis bergaya majalah pernikahan',
    sample: 'Playfair · Plus Jakarta',
    script: "'Playfair Display', Georgia, serif",
    heading: "'Playfair Display', Georgia, serif",
    body: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
} as const

export type FontPreset = keyof typeof FONT_PRESETS

export type InvitationEvent = {
  title: string
  date: string
  time: string
  location: string
  maps_url: string
}

export type StoryItem = {
  title: string
  date: string
  description: string
}

export type GiftAccount = {
  bank: string
  number: string
  holder: string
}

export type InvitationDetails = {
  font_preset: FontPreset
  bismillah: string
  groom_full_name: string
  groom_parents: string
  bride_full_name: string
  bride_parents: string
  events: InvitationEvent[]
  story_subtitle: string
  stories: StoryItem[]
  gift_note: string
  gifts: GiftAccount[]
  closing_text: string
  hero_photo_id: string | null
  groom_photo_id: string | null
  bride_photo_id: string | null
  gallery_photo_ids: string[]
}

export type PhotoAsset = {
  id: string
  storage_path: string
  mime_type: string
  file_size: number
  alt_text: string
  created_at: string
}

export const ANONYMOUS_DETAILS: InvitationDetails = {
  font_preset: 'keraton-klasik',
  bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
  groom_full_name: 'Nama Lengkap Mempelai Pria',
  groom_parents: 'Putra dari Bapak Nama Ayah & Ibu Nama Ibu',
  bride_full_name: 'Nama Lengkap Mempelai Wanita',
  bride_parents: 'Putri dari Bapak Nama Ayah & Ibu Nama Ibu',
  events: [
    {
      title: 'Akad Nikah',
      date: '',
      time: 'Pukul 08.00 WIB',
      location: 'Pendopo Ageng, Lokasi Acara Anda',
      maps_url: '',
    },
    {
      title: 'Resepsi',
      date: '',
      time: 'Pukul 11.00 – 14.00 WIB',
      location: 'Pendopo Ageng, Lokasi Acara Anda',
      maps_url: '',
    },
  ],
  story_subtitle: 'Sebuah kisah sederhana tentang dua hati yang dipertemukan takdir.',
  stories: [
    {
      title: 'Pertemuan',
      date: 'Jan 2022',
      description: 'Kami pertama kali bertemu dalam sebuah momen yang tak terduga dan penuh kehangatan.',
    },
    {
      title: 'Mulai Dekat',
      date: 'Mar 2022',
      description: 'Saling mengenal, berbagi cerita, dan tumbuh bersama melewati hari demi hari.',
    },
    {
      title: 'Lamaran',
      date: 'Jul 2025',
      description: 'Dengan restu kedua keluarga, kami memutuskan untuk melangkah ke jenjang lebih serius.',
    },
    {
      title: 'Pernikahan',
      date: 'Feb 2027',
      description: 'Kini, kami siap memulai babak baru dalam kehidupan bersama dengan penuh syukur.',
    },
  ],
  gift_note: 'Doa restu Anda merupakan karunia terindah bagi kami. Apabila berkenan memberikan tanda kasih, dapat disampaikan melalui informasi di bawah ini.',
  gifts: [
    {
      bank: 'Bank Transfer / E-Wallet',
      number: '0000 0000 0000',
      holder: 'a.n. Nama Mempelai',
    },
  ],
  closing_text: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.',
  hero_photo_id: null,
  groom_photo_id: null,
  bride_photo_id: null,
  gallery_photo_ids: [],
}

export function normalizeDetails(raw: unknown): InvitationDetails {
  let source = raw
  if (typeof source === 'string') {
    try { source = JSON.parse(source) } catch { source = null }
  }
  if (!source || typeof source !== 'object') {
    return structuredClone(ANONYMOUS_DETAILS)
  }
  const obj = source as Partial<InvitationDetails>
  const events = Array.isArray(obj.events)
    ? obj.events.slice(0, 6).map((item) => ({
        title: typeof item?.title === 'string' ? item.title : '',
        date: typeof item?.date === 'string' ? item.date : '',
        time: typeof item?.time === 'string' ? item.time : '',
        location: typeof item?.location === 'string' ? item.location : '',
        maps_url: typeof item?.maps_url === 'string' ? item.maps_url : '',
      }))
    : structuredClone(ANONYMOUS_DETAILS.events)
  const stories = Array.isArray(obj.stories)
    ? obj.stories.slice(0, 8).map((item) => ({
        title: typeof item?.title === 'string' ? item.title : '',
        date: typeof item?.date === 'string' ? item.date : '',
        description: typeof item?.description === 'string' ? item.description : '',
      }))
    : structuredClone(ANONYMOUS_DETAILS.stories)
  const gifts = Array.isArray(obj.gifts)
    ? obj.gifts.slice(0, 4).map((item) => ({
        bank: typeof item?.bank === 'string' ? item.bank : '',
        number: typeof item?.number === 'string' ? item.number : '',
        holder: typeof item?.holder === 'string' ? item.holder : '',
      }))
    : structuredClone(ANONYMOUS_DETAILS.gifts)
  const gallery = Array.isArray(obj.gallery_photo_ids)
    ? obj.gallery_photo_ids.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(0, 12)
    : []

  const fontPreset: FontPreset = typeof obj.font_preset === 'string' && Object.hasOwn(FONT_PRESETS, obj.font_preset)
    ? (obj.font_preset as FontPreset)
    : 'keraton-klasik'

  return {
    font_preset: fontPreset,
    bismillah: typeof obj.bismillah === 'string' ? obj.bismillah : ANONYMOUS_DETAILS.bismillah,
    groom_full_name: typeof obj.groom_full_name === 'string' ? obj.groom_full_name : '',
    groom_parents: typeof obj.groom_parents === 'string' ? obj.groom_parents : '',
    bride_full_name: typeof obj.bride_full_name === 'string' ? obj.bride_full_name : '',
    bride_parents: typeof obj.bride_parents === 'string' ? obj.bride_parents : '',
    events,
    story_subtitle: typeof obj.story_subtitle === 'string' ? obj.story_subtitle : ANONYMOUS_DETAILS.story_subtitle,
    stories,
    gift_note: typeof obj.gift_note === 'string' ? obj.gift_note : ANONYMOUS_DETAILS.gift_note,
    gifts,
    closing_text: typeof obj.closing_text === 'string' ? obj.closing_text : ANONYMOUS_DETAILS.closing_text,
    hero_photo_id: typeof obj.hero_photo_id === 'string' ? obj.hero_photo_id : null,
    groom_photo_id: typeof obj.groom_photo_id === 'string' ? obj.groom_photo_id : null,
    bride_photo_id: typeof obj.bride_photo_id === 'string' ? obj.bride_photo_id : null,
    gallery_photo_ids: gallery,
  }
}

export function extractReferencedPhotoIds(details: InvitationDetails): Set<string> {
  const ids = new Set<string>()
  if (details.hero_photo_id) ids.add(details.hero_photo_id)
  if (details.groom_photo_id) ids.add(details.groom_photo_id)
  if (details.bride_photo_id) ids.add(details.bride_photo_id)
  for (const id of details.gallery_photo_ids) ids.add(id)
  return ids
}

export function detectImage(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return PHOTO_FORMATS.jpeg
  }
  if (
    bytes.length >= 8
    && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return PHOTO_FORMATS.png
  }
  if (bytes.length >= 12) {
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
    const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11])
    if (riff === 'RIFF' && webp === 'WEBP') return PHOTO_FORMATS.webp
  }
  return null
}

export function photoUrl(id: string | null | undefined, scope: { admin: true } | { slug: string }): string | null {
  if (!id) return null
  if ('admin' in scope) return '/api/admin/photos/' + encodeURIComponent(id)
  return '/api/photos/' + encodeURIComponent(scope.slug) + '/' + encodeURIComponent(id)
}
