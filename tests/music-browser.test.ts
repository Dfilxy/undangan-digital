import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { localData, musicDirectory, mysqlConfig } from '../src/lib/local-data'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { createConnection } from 'mysql2/promise'

function audioFixture() {
  const rate = 8000
  const size = rate * 2 * 20
  const wave = Buffer.alloc(44 + size)
  wave.write('RIFF'); wave.writeUInt32LE(wave.length - 8, 4); wave.write('WAVEfmt ', 8)
  wave.writeUInt32LE(16, 16); wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22)
  wave.writeUInt32LE(rate, 24); wave.writeUInt32LE(rate * 2, 28)
  wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34); wave.write('data', 36); wave.writeUInt32LE(size, 40)
  return wave
}

const executablePath = process.env.VOW_CHROME_PATH
test('Laragon runs admin login, music upload, invitation publication, playback and draft privacy', {
  timeout: 90000, skip: !executablePath && 'Set VOW_CHROME_PATH to a local Chrome or Edge executable',
}, async () => {
  const base = process.env.VOW_TEST_BASE_URL || 'http://[::1]:8000'
  const login = await readFile(resolve(localData, 'admin-login.txt'), 'utf8')
  const email = /^Email: (.+)$/m.exec(login)?.[1]
  const password = /^Kata sandi: (.+)$/m.exec(login)?.[1]
  assert.ok(email && password, 'Run npm run setup:mysql first.')
  const slug = 'uji-' + crypto.randomUUID()
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const page = await browser.newPage()
    const guest = await browser.newContext()
    assert.equal((await guest.request.get(base + '/admin/dashboard', { maxRedirects: 0 })).status(), 307)
    await page.goto(base + '/admin/login')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Kata sandi').fill(password)
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.waitForURL(/\/admin\/dashboard$/)
    await page.getByRole('heading', { name: 'Ringkasan studio' }).waitFor()

    await page.goto(base + '/admin/musik')
    await page.getByRole('button', { name: 'Tambah lagu' }).click()
    await page.getByLabel('Judul', { exact: true }).fill(slug)
    await page.getByLabel('Artis').fill('Uji lokal')
    await page.locator('input[type=file]').setInputFiles({ name: 'test.wav', mimeType: 'audio/wav', buffer: audioFixture() })
    await page.getByRole('checkbox', { name: /Saya memiliki izin/ }).check()
    await page.getByRole('button', { name: 'Tambah ke pustaka' }).click()
    await page.getByRole('heading', { name: slug, exact: true }).waitFor()
    const track = page.getByRole('article').filter({ has: page.getByRole('heading', { name: slug, exact: true }) })
    await track.getByRole('button', { name: 'Pratinjau' }).click()
    const preview = await page.locator('audio').getAttribute('src')
    assert.ok(preview)
    assert.equal((await guest.request.get(base + preview)).status(), 404)

    await page.goto(base + '/admin/undangan/baru')
    const previewFrame = page.locator('.preview-frame.mobile')
    await previewFrame.getByRole('button', { name: /Buka Undangan/ }).click()
    await previewFrame.locator('.wedding-content').waitFor()
    await page.getByLabel('Judul undangan').fill('Uji lokal')
    await page.getByLabel('Slug URL publik').fill(slug)
    await page.getByLabel('Tanggal pernikahan utama').fill('2027-12-01')
    await page.getByLabel('Lokasi acara utama').fill('Pendopo Yogyakarta')
    await page.getByRole('button', { name: /Mempelai/ }).click()
    await page.getByLabel('Nama panggilan (di sampul)').first().fill('Raka')
    await page.getByLabel('Nama panggilan (di sampul)').last().fill('Amara')
    await page.getByRole('button', { name: /Musik & Terbit/ }).click()
    await page.getByLabel('Lagu dari pustaka musik').selectOption({ label: slug + ' · Uji lokal' })
    await page.getByLabel('Aktifkan musik latar').check()
    await page.getByLabel('Mulai pada detik').fill('2')
    await page.getByRole('button', { name: 'Simpan draf' }).click()
    await page.waitForURL(/\/admin\/undangan\/[0-9a-f-]{36}$/)
    const editor = page.url()
    await page.goto(base + '/admin/undangan')
    await page.getByRole('heading', { name: 'Uji lokal', exact: true }).waitFor()
    await page.goto(editor)
    assert.equal((await guest.request.get(base + '/' + slug)).status(), 404)
    assert.equal((await guest.request.get(base + '/api/music/' + slug)).status(), 404)

    await page.getByRole('button', { name: 'Terbitkan' }).click()
    await page.getByRole('button', { name: 'Tarik publikasi' }).waitFor()
    const response = await guest.request.get(base + '/api/music/' + slug, { headers: { Range: 'bytes=0-43' } })
    assert.equal(response.status(), 206)
    assert.equal((await response.body()).length, 44)
    const publicPage = await guest.newPage()
    await publicPage.setViewportSize({ width: 390, height: 844 })
    assert.equal((await publicPage.goto(base + '/' + slug + '?to=Keluarga+Budi'))?.status(), 200)
    await publicPage.getByText('Keluarga Budi', { exact: true }).waitFor()
    assert.equal(await publicPage.evaluate(() => document.documentElement.scrollWidth), 390)
    await publicPage.locator('audio[src]').waitFor({ state: 'attached' })
    await publicPage.getByRole('button', { name: 'Buka Undangan' }).click()
    await publicPage.getByRole('button', { name: 'Jeda musik' }).waitFor()
    await publicPage.waitForFunction(() => (document.querySelector('audio')?.currentTime ?? 0) >= 2)
    await publicPage.locator('.ceremony').scrollIntoViewIfNeeded()
    await publicPage.getByText('Pendopo Yogyakarta', { exact: true }).waitFor()
    assert.equal(await publicPage.locator('audio').count(), 1)
    await publicPage.getByRole('button', { name: 'Bisukan musik' }).click()

    await page.goto(base + '/admin/musik')
    assert.equal(await page.getByRole('article').filter({ hasText: slug }).getByRole('button', { name: 'Hapus' }).isDisabled(), true)
    await page.goto(editor)
    await page.getByRole('button', { name: 'Tarik publikasi' }).click()
    await page.getByRole('button', { name: 'Terbitkan' }).waitFor()
    assert.equal((await guest.request.get(base + '/api/music/' + slug)).status(), 404)
    await guest.close()
  } finally {
    await browser.close()
    const config = mysqlConfig()
    assert.ok(config)
    const connection = await createConnection(config)
    try {
      await connection.execute('DELETE FROM invitations WHERE slug=?', [slug])
      const [tracks] = await connection.execute('SELECT storage_path FROM music_library WHERE title=?', [slug])
      await connection.execute('DELETE FROM music_library WHERE title=?', [slug])
      const { unlink } = await import('node:fs/promises')
      for (const item of tracks as { storage_path: string }[]) {
        if (/^[a-f0-9-]{36}$/.test(item.storage_path)) {
          await unlink(resolve(musicDirectory, item.storage_path)).catch(() => {})
        }
      }
    } finally { await connection.end() }
  }
})
