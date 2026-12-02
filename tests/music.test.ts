import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspectAudio } from '../src/lib/audio-inspection'
import { ANONYMOUS_DETAILS, detectImage, extractReferencedPhotoIds, normalizeDetails } from '../src/lib/invitation-details'
import { detectAudio, DEFAULT_MUSIC, MAX_AUDIO_BYTES, normalizeExternalUrl, playbackOffset } from '../src/lib/music'
import { buildGuestUrl, buildWhatsAppUrl, formatShareMessage, parseGuestLines, SHARE_PRESETS } from '../src/lib/guest-share'
import { checkLoginRateLimit, clearLoginAttempts, recordFailedLogin, resetLoginRateLimiter } from '../src/lib/login-rate-limit'
import { detailsSchema, settingsSchema, trackDraftSchema } from '../src/lib/validation'

test('audio settings accept all four positions and enforce association and numeric limits', () => {
  for (const player_position of ['bottom-right', 'bottom-left', 'top-left', 'top-right']) {
    assert.equal(settingsSchema.safeParse({ ...DEFAULT_MUSIC, player_position }).success, true)
  }
  for (const patch of [{ enabled: true }, { volume: 101 }, { volume: -1 }, { volume: 1.5 },
    { start_time: NaN }, { start_time: -1 }, { start_time: 86401 }, { player_position: 'center' }]) {
    assert.equal(settingsSchema.safeParse({ ...DEFAULT_MUSIC, ...patch }).success, false)
  }
})
test('validates a direct HTTPS source and requires authorization', () => {
  const source = { kind: 'external', url: 'https://example.com/audio.mp3', duration: 1 }
  assert.equal(normalizeExternalUrl(source.url), source.url)
  assert.equal(trackDraftSchema.safeParse({ source, title: 'Lagu', artist: '', authorized: true }).success, true)
  assert.equal(trackDraftSchema.safeParse({ source, title: 'Lagu', artist: '', authorized: false }).success, false)
  for (const url of ['http://example.com/a', 'javascript:alert(1)', 'https://user@example.com/a', 'https://localhost/a']) {
    assert.equal(trackDraftSchema.safeParse({ source: { ...source, url }, title: 'Lagu', artist: '', authorized: true }).success, false)
  }
})
test('classifies supported file headers independently of client MIME', () => {
  for (const [header, mime] of [
    ['ID3', 'audio/mpeg'], ['RIFF1234WAVE', 'audio/wav'], ['0000ftyp', 'audio/mp4'], ['OggS', 'audio/ogg'],
  ]) assert.equal(detectAudio(new TextEncoder().encode(header)), mime)
  assert.equal(detectAudio(new TextEncoder().encode('<html>')), null)
})
test('rejects oversize files, empty files and truncated or spoofed audio', async () => {
  for (const blob of [new Blob(), new Blob([new Uint8Array(MAX_AUDIO_BYTES + 1)]),
    new Blob(['<html>'], { type: 'audio/mpeg' }), new Blob(['RIFF1234WAVE'])]) {
    await assert.rejects(inspectAudio(blob))
  }
})
test('derives the real MIME and duration from a generated PCM WAV file', async () => {
  const sampleRate = 8000
  const size = 2 * sampleRate
  const data = Buffer.alloc(44 + size)
  data.write('RIFF'); data.writeUInt32LE(data.length - 8, 4); data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22)
  data.writeUInt32LE(sampleRate, 24); data.writeUInt32LE(2 * sampleRate, 28)
  data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(size, 40)
  const audio = await inspectAudio(new Blob([data], { type: 'application/octet-stream' }))
  assert.equal(audio.duration, 1)
  assert.equal(audio.mime, 'audio/wav')
})
test('falls back to the beginning if a replacement track is shorter than the saved offset', () => {
  assert.equal(playbackOffset(10, 60), 10)
  assert.equal(playbackOffset(10, 8), 0)
  assert.equal(playbackOffset(10, 10), 0)
})
test('detects valid image magic bytes and rejects non-image payloads', () => {
  assert.equal(detectImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg')
  assert.equal(detectImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'image/png')
  assert.equal(detectImage(new TextEncoder().encode('RIFF1234WEBP')), 'image/webp')
  assert.equal(detectImage(new TextEncoder().encode('<svg></svg>')), null)
})
test('validates invitation details and extracts referenced photo ids safely', () => {
  assert.equal(detailsSchema.safeParse(ANONYMOUS_DETAILS).success, true)
  const badMaps = {
    ...ANONYMOUS_DETAILS,
    events: [{ title: 'Akad', date: '', time: '08.00', location: 'Jogja', maps_url: 'javascript:alert(1)' }],
  }
  assert.equal(detailsSchema.safeParse(badMaps).success, false)
  const heroId = '083c0b9e-4399-4f4d-8bc2-e5726bcb7334'
  const galId = '701bec58-4d30-49e1-a17d-4609b53a651d'
  const normalized = normalizeDetails(JSON.stringify({ hero_photo_id: heroId, gallery_photo_ids: [galId] }))
  const refs = extractReferencedPhotoIds(normalized)
  assert.equal(refs.has(heroId), true)
  assert.equal(refs.has(galId), true)
  assert.equal(refs.size, 2)
})
test('rate limits repeated failed admin login attempts and resets on success or window expiry', () => {
  resetLoginRateLimiter()
  const t0 = 1_700_000_000_000
  const ip = '203.0.113.10'
  const email = 'admin@vowstudio.test'
  for (let i = 0; i < 5; i += 1) {
    assert.equal(checkLoginRateLimit(ip, email, t0 + i * 1000).allowed, true)
    recordFailedLogin(ip, email, t0 + i * 1000)
  }
  const blocked = checkLoginRateLimit(ip, email, t0 + 10_000)
  assert.equal(blocked.allowed, false)
  assert.ok(blocked.retryAfterSeconds > 0)
  clearLoginAttempts(ip, email)
  assert.equal(checkLoginRateLimit(ip, email, t0 + 11_000).allowed, true)
  for (let i = 0; i < 5; i += 1) recordFailedLogin(ip, email, t0 + 20_000)
  assert.equal(checkLoginRateLimit(ip, email, t0 + 25_000).allowed, false)
  assert.equal(checkLoginRateLimit(ip, email, t0 + 20_000 + 15 * 60 * 1000).allowed, true)
})
test('parses guest lists and formats personalized invitation URLs and WhatsApp links', () => {
  const list = parseGuestLines('  Pak Budi  \n\nIbu Siti & Keluarga\npak budi\nMas Andi ')
  assert.deepEqual(list, ['Pak Budi', 'Ibu Siti & Keluarga', 'Mas Andi'])
  const url = buildGuestUrl('https://vowara.test/', 'arga-kirana', 'Ibu Siti & Keluarga')
  assert.equal(url, 'https://vowara.test/arga-kirana?to=Ibu+Siti+%26+Keluarga')
  const msg = formatShareMessage(SHARE_PRESETS.islami.build('Arga', 'Kirana'), 'Pak Budi', url)
  assert.ok(msg.includes('Kepada Yth. Pak Budi'))
  assert.ok(msg.includes(url))
  assert.ok(buildWhatsAppUrl(msg).startsWith('https://wa.me/?text='))
})
