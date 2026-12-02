'use client'

import {
  CalendarDays, Check, ChevronDown, ChevronRight, Clock3, Copy, CreditCard, ExternalLink,
  Gift, Heart, MapPin, Sparkles, X,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ANONYMOUS_DETAILS, DEFAULT_COUPLE_PHOTO, normalizeDetails, photoUrl,
  type InvitationDetails,
} from '@/lib/invitation-details'
import type { InvitationInput } from '@/lib/music'
import {
  BatikCorner, CelebrationOrnament, GebyokCrown, GoldDivider, GununganEmblem, RingsOrnament,
} from './javanese-ornaments'
import { Tilt3D } from './tilt-3d'

export type PhotoScope = { admin: true } | { slug: string } | { showcase: true }

type JavaneseProps = {
  invitation: InvitationInput
  dateLabel: string | null
  photoScope?: PhotoScope
}

const storyIcons = [Sparkles, Heart, CalendarDays, Sparkles]

function resolvePhoto(id: string | null | undefined, scope?: PhotoScope) {
  if (!id || !scope || 'showcase' in scope) return null
  return photoUrl(id, scope)
}

function formatDateId(iso: string) {
  if (!iso) return null
  const parsed = new Date(iso + 'T00:00:00Z')
  if (!Number.isFinite(parsed.getTime())) return null
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'UTC' }).format(parsed)
}

function initialLetter(name: string, fallback: string) {
  const clean = name.trim()
  return clean ? clean[0].toUpperCase() : fallback
}

function findScrollParent(el: HTMLElement | null): Element | null {
  let node = el
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node)
    if (/(auto|scroll)/.test(style.overflowY)) return node
    node = node.parentElement
  }
  return null
}

function staggerStyle(index: number): CSSProperties {
  return { '--stagger': `${index * 85}ms` } as CSSProperties
}

function Kawung() {
  return <div className="java-kawung" aria-hidden="true"><i /><i /><i /><i /></div>
}

function SectionHeading({ title, ghost, subtitle }: { title: string; ghost?: string; subtitle?: string }) {
  return (
    <div className="java-section-heading java-reveal" data-anim="fade-up">
      <div className="java-ghost-wrap">
        <span className="java-ghost-text" aria-hidden="true">{ghost ?? title}</span>
        <h2>{title}</h2>
      </div>
      {subtitle && <p className="java-subtitle">{subtitle}</p>}
      <GoldDivider className="java-divider" />
    </div>
  )
}

export function JavaneseCover({ invitation, dateLabel, guest, open, photoScope }: JavaneseProps & {
  guest?: string
  open: () => void
}) {
  const details = normalizeDetails(invitation.details)
  const customHero = resolvePhoto(details.hero_photo_id, photoScope)
  const heroSrc = customHero ?? DEFAULT_COUPLE_PHOTO
  const groomShort = invitation.groom || 'Nama Pria'
  const brideShort = invitation.bride || 'Nama Wanita'

  return <>
    <div className="java-cover-bg" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="java-hero-photo" src={heroSrc} alt="" />
    </div>
    <div className="java-doors" aria-hidden="true">
      <div className="java-door left" />
      <div className="java-door right" />
    </div>
    <div className="java-sparkles" aria-hidden="true">
      <span /><span /><span /><span /><span /><span /><span /><span />
    </div>
    <div className="java-cover-frame" aria-hidden="true">
      <BatikCorner className="java-corner top-left light" />
      <BatikCorner className="java-corner top-right light" />
      <BatikCorner className="java-corner bottom-left light" />
      <BatikCorner className="java-corner bottom-right light" />
    </div>
    <div className="java-cover-copy java-showcase-copy">
      <div className="java-hero-head">
        <GununganEmblem className="java-hero-gunungan" size={26} />
        <p className="java-label">{invitation.title || 'The Wedding Of'}</p>
        <h1 className="java-names">
          <span>{groomShort}</span>{' '}
          <em>&amp;</em>{' '}
          <span>{brideShort}</span>
        </h1>
        <GebyokCrown className="java-hero-crown" />
        {dateLabel && <time dateTime={invitation.wedding_date}>{dateLabel}</time>}
      </div>

      <Tilt3D maxTilt={10} className="java-cover-arch-wrap">
        <div className="java-cover-arch">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroSrc} alt={`${groomShort} & ${brideShort}`} />
        </div>
      </Tilt3D>

      <div className="java-hero-foot">
        <div className="java-recipient">
          <p>Kepada Yth. Bapak / Ibu / Saudara/i</p>
          {guest && <strong>{guest}</strong>}
        </div>
        <button className="java-open" type="button" onClick={open}>
          <span>Buka Undangan</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  </>
}

function Countdown({ date }: { date: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const update = () => setNow(Date.now())
    const initial = window.setTimeout(update, 0)
    const timer = window.setInterval(update, 1000)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
    }
  }, [])
  const target = Date.parse(date + 'T08:00:00+07:00')
  if (!Number.isFinite(target)) return null
  const remaining = now === null ? 0 : Math.max(0, Math.floor((target - now) / 1000))
  const values = [
    Math.floor(remaining / 86400),
    Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60,
    remaining % 60,
  ]
  return (
    <section className="java-section java-countdown">
      <SectionHeading title="Menuju Hari Bahagia" ghost="Count The Date" />
      <dl aria-label="Hitung mundur pernikahan">
        {['Hari', 'Jam', 'Menit', 'Detik'].map((label, index) => (
          <div key={label} className="java-reveal" data-anim="zoom-in" style={staggerStyle(index)}>
            <Tilt3D maxTilt={14} className="java-countdown-tile">
              <div className="java-countdown-inner">
                <dt>{label}</dt>
                <dd className="java-3d-pop">{now === null ? '—' : String(values[index]).padStart(2, '0')}</dd>
              </div>
            </Tilt3D>
          </div>
        ))}
      </dl>
    </section>
  )
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value.replace(/\s+/g, ''))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }
  return (
    <button type="button" className="java-copy-btn" onClick={copy}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span>{copied ? 'Tersalin!' : 'Salin'}</span>
    </button>
  )
}

export function JavaneseDetails({ invitation, dateLabel, photoScope }: JavaneseProps) {
  const columnRef = useRef<HTMLDivElement>(null)
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)
  const [giftsOpen, setGiftsOpen] = useState(true)

  const details: InvitationDetails = normalizeDetails(invitation.details)
  const customHeroPhoto = resolvePhoto(details.hero_photo_id, photoScope)
  const customGroomPhoto = resolvePhoto(details.groom_photo_id, photoScope)
  const customBridePhoto = resolvePhoto(details.bride_photo_id, photoScope)
  const heroSrc = customHeroPhoto ?? DEFAULT_COUPLE_PHOTO

  const customGallery = details.gallery_photo_ids
    .map((id, idx) => {
      const url = resolvePhoto(id, photoScope)
      return url ? { id, src: url, alt: `Galeri momen ${idx + 1}`, isDefault: false } : null
    })
    .filter((item): item is { id: string; src: string; alt: string; isDefault: boolean } => item !== null)

  const galleryItems = customGallery.length > 0
    ? customGallery
    : [
        { id: 'def-0', src: DEFAULT_COUPLE_PHOTO, alt: 'Potret mempelai pria', isDefault: true },
        { id: 'def-1', src: DEFAULT_COUPLE_PHOTO, alt: 'Pasangan dalam busana adat Jawa', isDefault: true },
        { id: 'def-2', src: DEFAULT_COUPLE_PHOTO, alt: 'Potret mempelai wanita', isDefault: true },
      ]

  const events = details.events.filter((e) => e.title || e.time || e.location)
  const effectiveEvents = events.length > 0
    ? events
    : (dateLabel || invitation.venue)
        ? [{ title: 'Hari Pernikahan', date: invitation.wedding_date, time: '', location: invitation.venue, maps_url: '' }]
        : []

  const stories = details.stories.filter((s) => s.title || s.description)
  const gifts = details.gifts.filter((g) => g.bank || g.number || g.holder)

  // Re-triggering 3D scroll choreography observing the active scroll container!
  useEffect(() => {
    const col = columnRef.current
    if (!col) return
    const items = Array.from(col.querySelectorAll<HTMLElement>('.java-reveal'))
    if (typeof IntersectionObserver !== 'function') {
      items.forEach((el) => el.classList.add('java-visible'))
      return
    }
    const scrollRoot = findScrollParent(col)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('java-visible')
          } else {
            entry.target.classList.remove('java-visible')
          }
        }
      },
      {
        root: scrollRoot,
        threshold: 0.08,
        rootMargin: '0px 0px -12px 0px',
      },
    )
    items.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [effectiveEvents.length, stories.length, galleryItems.length, gifts.length, giftsOpen])

  const groomShort = invitation.groom || 'Nama Pria'
  const brideShort = invitation.bride || 'Nama Wanita'
  const groomName = details.groom_full_name || groomShort
  const brideName = details.bride_full_name || brideShort
  const groomParents = details.groom_parents || ANONYMOUS_DETAILS.groom_parents
  const brideParents = details.bride_parents || ANONYMOUS_DETAILS.bride_parents
  const monogramLeft = initialLetter(groomShort, 'P')
  const monogramRight = initialLetter(brideShort, 'W')

  return (
    <div className="java-split-layout">
      {/* Desktop / Laptop Sticky Left Showcase Panel (hidden automatically on Mobile & Tablet) */}
      <aside className="java-desktop-stage" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="java-desktop-photo" src={heroSrc} alt="" />
        <div className="java-desktop-overlay" />
        <div className="java-sparkles" aria-hidden="true">
          <span /><span /><span /><span /><span /><span />
        </div>
        <div className="java-desktop-frame">
          <BatikCorner className="java-corner top-left" />
          <BatikCorner className="java-corner top-right" />
          <BatikCorner className="java-corner bottom-left" />
          <BatikCorner className="java-corner bottom-right" />
        </div>
        <div className="java-desktop-copy">
          <GununganEmblem size={30} className="java-desktop-gunungan" />
          <p className="java-desktop-label">{invitation.title || 'Undangan Pernikahan'}</p>
          <p className="java-desktop-names">{groomShort} <em>&amp;</em> {brideShort}</p>
          {dateLabel && <time>{dateLabel}</time>}
          <p className="java-desktop-quote">
            “Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu agar kamu cenderung dan merasa tenteram kepadanya.”
          </p>
        </div>
      </aside>

      {/* Seamless Unified Warm-Ivory Vertical Invitation Scroll */}
      <div ref={columnRef} className="java-column java-body">
        <div className="java-canvas-glow" aria-hidden="true" />
        <div className="java-sparkles subtle" aria-hidden="true">
          <span /><span /><span /><span /><span /><span />
        </div>

        {/* 1. Opening Arch Monogram Hero */}
        <section className="java-section java-opening-hero" id="java-beranda">
          <BatikCorner className="java-corner top-left light" />
          <BatikCorner className="java-corner top-right light" />
          <div className="java-reveal" data-anim="zoom-in">
            <Tilt3D maxTilt={9} className="java-arch-tilt">
              <div className="java-hero-arch-card">
                <GununganEmblem className="java-arch-gunungan" size={26} />
                <div className="java-monogram java-3d-pop">
                  <span>{monogramLeft}</span>
                  <i>&amp;</i>
                  <span>{monogramRight}</span>
                </div>
                {dateLabel && <time dateTime={invitation.wedding_date}>{dateLabel}</time>}
              </div>
            </Tilt3D>
          </div>
          <div className="java-opening-titles java-reveal" data-anim="fade-up" style={staggerStyle(1)}>
            <p className="java-kicker">{invitation.title || 'The Wedding Of'}</p>
            <h1 className="java-script-title">{groomShort} <em>&amp;</em> {brideShort}</h1>
            <GoldDivider className="java-divider" />
          </div>
        </section>

        {/* 2. Bride & Groom inside Double-Line White Frame (1-column vertical, spacious on mobile!) */}
        <section className="java-section" id="java-mempelai">
          <div className="java-paper-frame">
            <SectionHeading title="Mempelai" ghost="Bride & Groom" />
            <div className="java-welcome-intro java-reveal" data-anim="fade-up">
              {details.bismillah && (
                <p className="java-bismillah" lang="ar" dir="rtl">{details.bismillah}</p>
              )}
              <p className="java-greeting">
                {invitation.greeting || 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:'}
              </p>
            </div>

            <div className="java-couple-stack">
              <div className="java-person java-reveal" data-anim="slide-left" style={staggerStyle(0)}>
                <Tilt3D maxTilt={14} className="java-medallion-3d">
                  <div className="java-portrait-halo">
                    <span className={'java-portrait' + (customGroomPhoto ? ' custom-photo' : ' portrait-0')}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={customGroomPhoto ?? DEFAULT_COUPLE_PHOTO} alt={groomName} />
                    </span>
                  </div>
                </Tilt3D>
                <span className="java-person-nick">{groomShort}</span>
                <h3>{groomName}</h3>
                <p>{groomParents}</p>
              </div>

              <div className="java-couple-amp java-reveal" data-anim="zoom-in" style={staggerStyle(1)} aria-hidden="true">
                <GununganEmblem size={44} className="java-mid-gunungan" />
              </div>

              <div className="java-person java-reveal" data-anim="slide-right" style={staggerStyle(2)}>
                <Tilt3D maxTilt={14} className="java-medallion-3d">
                  <div className="java-portrait-halo">
                    <span className={'java-portrait' + (customBridePhoto ? ' custom-photo' : ' portrait-1')}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={customBridePhoto ?? DEFAULT_COUPLE_PHOTO} alt={brideName} />
                    </span>
                  </div>
                </Tilt3D>
                <span className="java-person-nick">{brideShort}</span>
                <h3>{brideName}</h3>
                <p>{brideParents}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Countdown on the exact same seamless ivory canvas */}
        {dateLabel && <Countdown date={invitation.wedding_date} />}

        {/* 4. Wedding Events inside Tall Double-Line Arch Card */}
        {effectiveEvents.length > 0 && (
          <section className="java-section" id="java-acara">
            <div className="java-arch-panel">
              <SectionHeading title="Rangkaian Acara" ghost="Wedding Event" />
              <div className="java-events-list">
                {effectiveEvents.map((ev, index) => {
                  const evDate = ev.date ? formatDateId(ev.date) : dateLabel
                  const evLoc = ev.location || invitation.venue
                  const Icon = index % 2 === 0 ? RingsOrnament : CelebrationOrnament
                  return (
                    <div
                      className="java-reveal"
                      data-anim="card-3d"
                      style={staggerStyle(index)}
                      key={index}
                    >
                      <Tilt3D maxTilt={7} className="java-event-tilt">
                        <article className="java-event-card">
                          <div className="java-event-icon-wrap java-3d-pop">
                            <Icon className="java-event-icon" />
                          </div>
                          {ev.title && <h3>{ev.title}</h3>}
                          <dl className="java-event">
                            {evDate && (
                              <div>
                                <dt><CalendarDays size={14} aria-hidden="true" /><span className="sr-only">Tanggal</span></dt>
                                <dd><time dateTime={ev.date || invitation.wedding_date}>{evDate}</time></dd>
                              </div>
                            )}
                            {ev.time && (
                              <div>
                                <dt><Clock3 size={14} aria-hidden="true" /><span className="sr-only">Waktu</span></dt>
                                <dd>{ev.time}</dd>
                              </div>
                            )}
                            {evLoc && (
                              <div>
                                <dt><MapPin size={14} aria-hidden="true" /><span className="sr-only">Lokasi</span></dt>
                                <dd>{evLoc}</dd>
                              </div>
                            )}
                          </dl>
                          {ev.maps_url && (
                            <a
                              className="java-pill-btn java-3d-pop"
                              href={ev.maps_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <MapPin size={14} aria-hidden="true" />
                              <span>Lihat Lokasi</span>
                              <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          )}
                        </article>
                      </Tilt3D>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* 5. Love Story on the exact same seamless ivory canvas */}
        {stories.length > 0 && (
          <section className="java-section java-story">
            <SectionHeading title="Perjalanan Kami" ghost="Love Story" subtitle={details.story_subtitle} />
            <ol>
              {stories.map((item, idx) => {
                const Icon = storyIcons[idx % storyIcons.length]
                return (
                  <li key={idx} className="java-reveal" data-anim="card-3d" style={staggerStyle(idx)}>
                    <Tilt3D maxTilt={6} className="java-story-tilt">
                      <div className="java-story-card">
                        <div className="java-story-head">
                          <span className="java-story-badge" aria-hidden="true">
                            <Icon size={15} />
                          </span>
                          <div>
                            <h3>{item.title}</h3>
                            {item.date && <time>{item.date}</time>}
                          </div>
                        </div>
                        <p>{item.description}</p>
                      </div>
                    </Tilt3D>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {/* 6. Gallery on the exact same seamless ivory canvas */}
        <section className="java-section java-gallery" id="java-galeri">
          <SectionHeading title="Galeri Cerita" ghost="Our Gallery" />
          <div className="java-gallery-grid">
            {galleryItems.map((item, index) => (
              <div
                key={item.id}
                className={'java-reveal' + (index === 0 && galleryItems.length % 2 === 1 ? ' span-full' : '')}
                data-anim="zoom-in"
                style={staggerStyle(index)}
              >
                <Tilt3D maxTilt={9} className="java-gallery-tilt">
                  <button
                    type="button"
                    className={'java-gallery-photo' + (item.isDefault ? ` gallery-${index}` : '')}
                    onClick={() => setLightbox({ src: item.src, alt: item.alt })}
                    aria-label={`Perbesar ${item.alt}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.src} alt={item.alt} />
                  </button>
                </Tilt3D>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Wedding Gift with collapsible 3D Metallic ATM Cards */}
        <section className="java-section java-gift" id="java-hadiah">
          <SectionHeading title="Hadiah Pernikahan" ghost="Wedding Gift" />
          {details.gift_note && <p className="java-gift-note java-reveal" data-anim="fade-up">{details.gift_note}</p>}
          {gifts.length > 0 && (
            <div className="java-gift-wrap">
              <button
                type="button"
                className="java-pill-btn java-gift-toggle"
                aria-expanded={giftsOpen}
                onClick={() => setGiftsOpen((v) => !v)}
              >
                <Gift size={15} aria-hidden="true" />
                <span>{giftsOpen ? 'Sembunyikan Rekening' : 'Kirim Hadiah'}</span>
                <ChevronDown size={15} className={giftsOpen ? 'rotated' : undefined} aria-hidden="true" />
              </button>

              {giftsOpen && (
                <div className="java-gift-grid">
                  {gifts.map((gift, idx) => (
                    <div className="java-reveal java-visible" data-anim="card-3d" style={staggerStyle(idx)} key={idx}>
                      <Tilt3D maxTilt={10} className="java-gift-tilt">
                        <article className="java-gift-card">
                          <div className="java-gift-card-head">
                            <span className="java-gift-chip" aria-hidden="true" />
                            <p className="java-gift-bank">{gift.bank}</p>
                            <CreditCard size={17} className="java-gift-icon" aria-hidden="true" />
                          </div>
                          <strong className="java-gift-number java-3d-pop">{gift.number}</strong>
                          <div className="java-gift-card-foot">
                            <p className="java-gift-holder">{gift.holder}</p>
                            {gift.number && <CopyButton value={gift.number} />}
                          </div>
                        </article>
                      </Tilt3D>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 8. Seamless Closing */}
        <footer className="java-section java-closing">
          <BatikCorner className="java-corner bottom-left light" />
          <BatikCorner className="java-corner bottom-right light" />
          <div className="java-closing-inner java-reveal" data-anim="fade-up">
            <Kawung />
            <p className="java-closing-kicker">Terima Kasih</p>
            <p>{details.closing_text || 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.'}</p>
            <div className="java-heart-line" aria-hidden="true">
              <span /><Heart size={14} /><span />
            </div>
            <strong className="java-closing-names">
              {groomShort} &amp; {brideShort}
            </strong>
          </div>
        </footer>
      </div>

      {lightbox && (
        <div
          className="java-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt}
          onClick={() => setLightbox(null)}
        >
          <div className="java-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="java-lightbox-close" onClick={() => setLightbox(null)} aria-label="Tutup foto">
              <X size={20} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox.src} alt={lightbox.alt} />
          </div>
        </div>
      )}
    </div>
  )
}
