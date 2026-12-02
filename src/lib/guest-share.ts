export type SharePresetId = 'islami' | 'formal' | 'santai'

export type SharePreset = {
  id: SharePresetId
  label: string
  build: (groom: string, bride: string) => string
}

export const SHARE_PRESETS: Record<SharePresetId, SharePreset> = {
  islami: {
    id: 'islami',
    label: 'Islami (Formal)',
    build: (groom, bride) => [
      'Assalamu\'alaikum Wr. Wb.',
      '',
      'Kepada Yth. [nama],',
      '',
      `Dengan memohon rahmat dan ridho Allah SWT, tanpa mengurangi rasa hormat kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami, ${groom} & ${bride}.`,
      '',
      'Informasi lengkap acara dapat diakses melalui tautan berikut:',
      '[link]',
      '',
      'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir serta memberikan doa restu.',
      '',
      'Wassalamu\'alaikum Wr. Wb.',
      `Hormat kami, ${groom} & ${bride}`,
    ].join('\n'),
  },
  formal: {
    id: 'formal',
    label: 'Nasional (Formal)',
    build: (groom, bride) => [
      'Kepada Yth. [nama],',
      '',
      `Tanpa mengurangi rasa hormat, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri hari bahagia pernikahan kami, ${groom} & ${bride}.`,
      '',
      'Detail waktu, lokasi, dan rangkaian acara tersedia di undangan digital berikut:',
      '[link]',
      '',
      'Kehadiran serta doa restu Bapak/Ibu/Saudara/i merupakan kebahagiaan yang sangat berarti bagi kami.',
      '',
      `Hormat kami, ${groom} & ${bride}`,
    ].join('\n'),
  },
  santai: {
    id: 'santai',
    label: 'Santai (Teman)',
    build: (groom, bride) => [
      'Halo [nama]!',
      '',
      `Kabar bahagia nih — kami (${groom} & ${bride}) mau melangsungkan pernikahan dan bakal senang banget kalau kamu bisa hadir merayakan bareng kami!`,
      '',
      'Buka undangan digitalnya di sini ya:',
      '[link]',
      '',
      'Ditunggu kehadirannya dan terima kasih banyak atas doa baiknya!',
    ].join('\n'),
  },
}

export function parseGuestLines(raw: string): string[] {
  const seen = new Set<string>()
  const names: string[] = []
  for (const line of raw.split(/\r?\n/)) {
    const cleaned = line.trim().replace(/\s+/g, ' ').slice(0, 100)
    if (!cleaned) continue
    const key = cleaned.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(cleaned)
  }
  return names
}

export function buildGuestUrl(origin: string, slug: string, guestName: string): string {
  const base = origin.replace(/\/+$/, '')
  const params = new URLSearchParams({ to: guestName.trim().slice(0, 100) })
  return `${base}/${encodeURIComponent(slug)}?${params.toString()}`
}

export function formatShareMessage(template: string, guestName: string, guestUrl: string): string {
  return template
    .replaceAll('[nama]', guestName)
    .replaceAll('[link]', guestUrl)
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}
