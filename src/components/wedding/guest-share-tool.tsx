'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
  Check, Copy, ExternalLink, Link2, MessageCircle, Plus, Search, Trash2, Users,
} from 'lucide-react'
import {
  buildGuestUrl,
  buildWhatsAppUrl,
  formatShareMessage,
  parseGuestLines,
  SHARE_PRESETS,
  type SharePresetId,
} from '@/lib/guest-share'

type GuestEntry = {
  id: string
  name: string
  sent: boolean
}

export function GuestShareTool({
  slug,
  title,
  groom,
  bride,
  fallbackOrigin,
}: {
  slug: string
  title: string
  groom: string
  bride: string
  fallbackOrigin: string
}) {
  const storageKey = `vowara_sebar_${slug}`
  const defaultTemplate = SHARE_PRESETS.islami.build(groom, bride)

  const [origin, setOrigin] = useState(fallbackOrigin)
  const [bulkInput, setBulkInput] = useState('')
  const [guests, setGuests] = useState<GuestEntry[]>([])
  const [preset, setPreset] = useState<SharePresetId>('islami')
  const [template, setTemplate] = useState(defaultTemplate)
  const [search, setSearch] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (window.location.origin) setOrigin(window.location.origin)
      try {
        const raw = window.localStorage.getItem(storageKey)
        if (raw) {
          const parsed = JSON.parse(raw) as {
            guests?: GuestEntry[]
            template?: string
            preset?: SharePresetId
          }
          if (Array.isArray(parsed.guests)) {
            setGuests(
              parsed.guests
                .filter((g) => g && typeof g.name === 'string' && g.name.trim())
                .map((g) => ({
                  id: typeof g.id === 'string' ? g.id : crypto.randomUUID(),
                  name: g.name.trim().slice(0, 100),
                  sent: Boolean(g.sent),
                })),
            )
          }
          if (typeof parsed.template === 'string' && parsed.template.trim()) {
            setTemplate(parsed.template)
          }
          if (parsed.preset && parsed.preset in SHARE_PRESETS) {
            setPreset(parsed.preset)
          }
        }
      } catch {
        // Ignore storage read errors
      }
      setHydrated(true)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [storageKey])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ guests, template, preset }))
    } catch {
      // Ignore storage write errors
    }
  }, [hydrated, storageKey, guests, template, preset])

  function handleAddGuests() {
    const incoming = parseGuestLines(bulkInput)
    if (!incoming.length) return
    setGuests((prev) => {
      const existing = new Set(prev.map((item) => item.name.toLowerCase()))
      const added: GuestEntry[] = []
      for (const name of incoming) {
        if (!existing.has(name.toLowerCase())) {
          existing.add(name.toLowerCase())
          added.push({ id: crypto.randomUUID(), name, sent: false })
        }
      }
      return [...prev, ...added]
    })
    setBulkInput('')
  }

  function handlePresetChange(nextId: SharePresetId) {
    setPreset(nextId)
    setTemplate(SHARE_PRESETS[nextId].build(groom, bride))
  }

  function markSent(id: string, sent = true) {
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, sent } : g)))
  }

  function removeGuest(id: string) {
    setGuests((prev) => prev.filter((g) => g.id !== id))
  }

  function clearAllGuests() {
    setGuests([])
  }

  async function copyText(key: string, text: string, guestId?: string) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    setCopiedId(key)
    if (guestId) markSent(guestId, true)
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === key ? null : cur))
    }, 2000)
  }

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return guests
    return guests.filter((g) => g.name.toLowerCase().includes(q))
  }, [guests, search])

  const sentCount = useMemo(() => guests.filter((g) => g.sent).length, [guests])
  const sampleName = guests[0]?.name ?? 'Bapak Budi Santoso'
  const sampleUrl = buildGuestUrl(origin, slug, sampleName)
  const sampleMessage = formatShareMessage(template, sampleName, sampleUrl)

  return (
    <div className="sebar-shell">
      <header className="sebar-header">
        <div className="sebar-header-inner">
          <Link href="/" className="sebar-brand" aria-label="Temuarsa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal/temuarsa-logo-light.png" alt="Temuarsa" className="sebar-logo" />
          </Link>
          <div className="sebar-header-actions">
            <Link href={'/' + slug} target="_blank" className="sebar-open-btn">
              <ExternalLink size={14} aria-hidden="true" />
              <span>Buka Undangan</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="sebar-main">
        <section className="sebar-hero">
          <span className="sebar-eyebrow">Alat Sebar Undangan Personal</span>
          <h1>{groom} &amp; {bride}</h1>
          <p>
            Ketik atau tempel daftar nama tamu di bawah ini untuk otomatis membuat link undangan bertuliskan nama
            masing-masing tamu, lalu kirim langsung ke WhatsApp.
          </p>
          <div className="sebar-meta-row">
            <span>Undangan: <strong>{title}</strong></span>
            <span>·</span>
            <span>Total tamu: <strong>{guests.length}</strong></span>
            <span>·</span>
            <span>Sudah dikirim: <strong>{sentCount}</strong></span>
          </div>
        </section>

        <div className="sebar-grid">
          {/* Left column: Input tamu + Template WA */}
          <div className="sebar-col">
            <section className="sebar-card">
              <div className="sebar-card-head">
                <span className="sebar-step-num">01</span>
                <div>
                  <h2>Masukkan Daftar Nama Tamu</h2>
                  <small>Tulis 1 nama per baris (bisa langsung tempel puluhan nama sekaligus).</small>
                </div>
              </div>

              <label>
                Daftar nama tamu
                <textarea
                  rows={6}
                  value={bulkInput}
                  onChange={(e) => setBulkInput(e.target.value)}
                  placeholder={'Bapak Budi Santoso\nIbu Siti Aminah & Keluarga\nMas Andi\nKeluarga Besar RT 05'}
                />
              </label>

              <div className="sebar-card-actions">
                <button
                  type="button"
                  className="primary-red"
                  onClick={handleAddGuests}
                  disabled={!bulkInput.trim()}
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>Tambahkan ke Daftar</span>
                </button>
                <small className="sebar-hint">Daftar otomatis tersimpan di browser Anda.</small>
              </div>
            </section>

            <section className="sebar-card">
              <div className="sebar-card-head">
                <span className="sebar-step-num">02</span>
                <div>
                  <h2>Kata Pengantar WhatsApp</h2>
                  <small>Gunakan kode <code>[nama]</code> untuk nama tamu dan <code>[link]</code> untuk tautan undangan.</small>
                </div>
              </div>

              <div className="sebar-presets" role="group" aria-label="Pilih gaya pesan">
                {(Object.values(SHARE_PRESETS)).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={'sebar-preset-btn' + (preset === item.id ? ' active' : '')}
                    onClick={() => handlePresetChange(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <label>
                Isi teks pengantar
                <textarea
                  rows={8}
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                />
              </label>

              <div className="sebar-preview-box">
                <span className="sebar-preview-label">Contoh Pesan ({sampleName})</span>
                <pre>{sampleMessage}</pre>
              </div>
            </section>
          </div>

          {/* Right column: Daftar Tamu Siap Kirim */}
          <section className="sebar-card sebar-list-card">
            <div className="sebar-list-top">
              <div className="sebar-card-head">
                <span className="sebar-step-num">03</span>
                <div>
                  <h2>Daftar Tamu Siap Kirim</h2>
                  <small>{sentCount} dari {guests.length} tamu ditandai terkirim.</small>
                </div>
              </div>
              {guests.length > 0 && (
                <button type="button" className="danger compact" onClick={clearAllGuests}>
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Bersihkan</span>
                </button>
              )}
            </div>

            {guests.length > 0 && (
              <div className="sebar-search">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama tamu..."
                  aria-label="Cari nama tamu"
                />
              </div>
            )}

            {guests.length === 0 ? (
              <div className="sebar-empty">
                <span className="sebar-empty-icon" aria-hidden="true"><Users size={24} /></span>
                <strong>Belum ada nama tamu di daftar</strong>
                <p>
                  Ketik atau tempel daftar nama tamu di kolom Langkah 01, lalu klik{' '}
                  <strong>Tambahkan ke Daftar</strong> untuk membuat link personal dan tombol kirim WhatsApp.
                </p>
              </div>
            ) : filteredGuests.length === 0 ? (
              <div className="sebar-empty">
                <strong>Nama tidak ditemukan</strong>
                <p>Tidak ada tamu yang cocok dengan pencarian &ldquo;{search}&rdquo;.</p>
              </div>
            ) : (
              <ul className="sebar-guest-list">
                {filteredGuests.map((guest) => {
                  const guestUrl = buildGuestUrl(origin, slug, guest.name)
                  const fullMessage = formatShareMessage(template, guest.name, guestUrl)
                  const waHref = buildWhatsAppUrl(fullMessage)
                  const msgCopied = copiedId === `msg:${guest.id}`
                  const linkCopied = copiedId === `link:${guest.id}`

                  return (
                    <li key={guest.id} className={'sebar-guest-item' + (guest.sent ? ' sent' : '')}>
                      <div className="sebar-guest-main">
                        <label className="sebar-guest-check">
                          <input
                            type="checkbox"
                            checked={guest.sent}
                            onChange={(e) => markSent(guest.id, e.target.checked)}
                          />
                          <span className="sebar-guest-name">{guest.name}</span>
                        </label>
                        <span className={'sebar-status' + (guest.sent ? ' done' : '')}>
                          {guest.sent ? 'Terkirim' : 'Belum'}
                        </span>
                      </div>

                      <div className="sebar-guest-url" title={guestUrl}>
                        {guestUrl}
                      </div>

                      <div className="sebar-guest-actions">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          className="sebar-wa-btn"
                          onClick={() => markSent(guest.id, true)}
                        >
                          <MessageCircle size={14} aria-hidden="true" />
                          <span>Kirim WA</span>
                        </a>

                        <button
                          type="button"
                          className="secondary compact"
                          onClick={() => copyText(`msg:${guest.id}`, fullMessage, guest.id)}
                        >
                          {msgCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                          <span>{msgCopied ? 'Tersalin' : 'Salin Pesan'}</span>
                        </button>

                        <button
                          type="button"
                          className="secondary compact"
                          onClick={() => copyText(`link:${guest.id}`, guestUrl)}
                        >
                          {linkCopied ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
                          <span>{linkCopied ? 'Tersalin' : 'Link'}</span>
                        </button>

                        <a
                          href={guestUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="button secondary compact"
                          title="Lihat tampilan undangan untuk tamu ini"
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          <span>Buka</span>
                        </a>

                        <button
                          type="button"
                          className="sebar-del-btn"
                          onClick={() => removeGuest(guest.id)}
                          aria-label={`Hapus ${guest.name}`}
                          title="Hapus dari daftar"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
