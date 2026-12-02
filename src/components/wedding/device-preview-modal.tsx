'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Laptop, Maximize2, RotateCcw, SlidersHorizontal, Smartphone, Tablet, Undo2, X,
} from 'lucide-react'
import {
  FONT_PRESETS, normalizeDetails, type FontPreset,
} from '@/lib/invitation-details'
import type { InvitationInput, MusicSettings } from '@/lib/music'
import { WeddingInvitation } from './invitation'
import type { PhotoScope } from './javanese'
import type { AudioSource } from './use-wedding-audio'

export type PreviewDevice = 'mobile' | 'tablet' | 'desktop' | 'full'

const DEVICES: Record<PreviewDevice, {
  label: string
  width: number | null
  height: number | null
  badge: string
  icon: typeof Smartphone
}> = {
  mobile: { label: 'HP', width: 390, height: 844, badge: '390 × 844 px', icon: Smartphone },
  tablet: { label: 'Tablet', width: 768, height: 1024, badge: '768 × 1024 px', icon: Tablet },
  desktop: { label: 'Laptop', width: 1280, height: 800, badge: '1280 × 800 px', icon: Laptop },
  full: { label: 'Penuh', width: null, height: null, badge: '100% Layar', icon: Maximize2 },
}

export function DevicePreviewModal({
  open,
  onClose,
  initialDevice = 'mobile',
  allowSimulation = false,
  invitation,
  music,
  source,
  guest,
  photoScope,
  showcase,
}: {
  open: boolean
  onClose: () => void
  initialDevice?: PreviewDevice
  allowSimulation?: boolean
  invitation: InvitationInput
  music: MusicSettings
  source: AudioSource | null
  guest?: string
  photoScope?: PhotoScope
  showcase?: boolean
}) {
  const baseDetails = normalizeDetails(invitation.details)
  const [device, setDevice] = useState<PreviewDevice>(initialDevice)
  const [revision, setRevision] = useState(0)
  const [simOpen, setSimOpen] = useState(() => {
    if (!allowSimulation) return false
    if (typeof window !== 'undefined' && window.innerWidth <= 900) return false
    return true
  })
  const [simGroom, setSimGroom] = useState(invitation.groom)
  const [simBride, setSimBride] = useState(invitation.bride)
  const [simGroomFull, setSimGroomFull] = useState(baseDetails.groom_full_name)
  const [simBrideFull, setSimBrideFull] = useState(baseDetails.bride_full_name)
  const [simGroomParents, setSimGroomParents] = useState(baseDetails.groom_parents)
  const [simBrideParents, setSimBrideParents] = useState(baseDetails.bride_parents)
  const [simDate, setSimDate] = useState(invitation.wedding_date)
  const [simVenue, setSimVenue] = useState(invitation.venue)
  const [simGuest, setSimGuest] = useState(guest ?? 'Bapak / Ibu Tamu Undangan')
  const [simFont, setSimFont] = useState<FontPreset>(baseDetails.font_preset)

  const stageRef = useRef<HTMLDivElement>(null)
  const [stageSize, setStageSize] = useState({ width: 1200, height: 760 })

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open || !stageRef.current) return
    const el = stageRef.current
    const update = () => {
      setStageSize({ width: el.clientWidth, height: el.clientHeight })
    }
    update()
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(update)
      ro.observe(el)
      return () => ro.disconnect()
    }
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [open, simOpen])

  if (!open) return null

  function resetSimulation() {
    setSimGroom(invitation.groom)
    setSimBride(invitation.bride)
    setSimGroomFull(baseDetails.groom_full_name)
    setSimBrideFull(baseDetails.bride_full_name)
    setSimGroomParents(baseDetails.groom_parents)
    setSimBrideParents(baseDetails.bride_parents)
    setSimDate(invitation.wedding_date)
    setSimVenue(invitation.venue)
    setSimGuest(guest ?? 'Bapak / Ibu Tamu Undangan')
    setSimFont(baseDetails.font_preset)
  }

  const effectiveInvitation: InvitationInput = allowSimulation
    ? {
        ...invitation,
        groom: simGroom || 'Nama Pria',
        bride: simBride || 'Nama Wanita',
        wedding_date: simDate || invitation.wedding_date,
        venue: simVenue,
        details: {
          ...baseDetails,
          font_preset: simFont,
          groom_full_name: simGroomFull || simGroom || baseDetails.groom_full_name,
          bride_full_name: simBrideFull || simBride || baseDetails.bride_full_name,
          groom_parents: simGroomParents,
          bride_parents: simBrideParents,
          events: baseDetails.events.map((ev) => ({
            ...ev,
            location: simVenue || ev.location,
          })),
        },
      }
    : invitation

  const effectiveGuest = allowSimulation ? simGuest : guest

  const spec = DEVICES[device]
  const isCompactStage = stageSize.width <= 640
  const paddingX = device === 'full' ? 0 : isCompactStage ? 16 : 40
  const paddingY = device === 'full' ? 0 : isCompactStage ? 16 : 40
  const availW = Math.max(240, stageSize.width - paddingX)
  const availH = Math.max(280, stageSize.height - paddingY)

  const scale = spec.width && spec.height
    ? Math.min(1, availW / spec.width, availH / spec.height)
    : 1
  const scaledPercent = Math.round(scale * 100)

  return (
    <div
      className="dp-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau dan simulasi tema"
      onClick={onClose}
    >
      <div className="dp-shell" onClick={(e) => e.stopPropagation()}>
        <header className="dp-bar">
          <div className="dp-bar-left">
            <strong className="dp-title">{allowSimulation ? 'Simulasi Tema' : 'Preview'}</strong>
            <span className="dp-dim-pill">
              {spec.badge}{scale < 1 ? ` · ${scaledPercent}%` : ''}
            </span>
          </div>

          <div className="dp-switcher" role="group" aria-label="Pilih ukuran layar">
            {(Object.entries(DEVICES) as [PreviewDevice, (typeof DEVICES)[PreviewDevice]][]).map(([key, item]) => {
              const Icon = item.icon
              return (
                <button
                  key={key}
                  type="button"
                  className={'dp-device-btn' + (device === key ? ' active' : '')}
                  onClick={() => setDevice(key)}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          <div className="dp-bar-right">
            {allowSimulation && (
              <button
                type="button"
                className={'dp-action-btn dp-sim-toggle-btn' + (simOpen ? ' active-toggle' : '')}
                onClick={() => setSimOpen((v) => !v)}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>{simOpen ? 'Tutup Form' : 'Ubah Nama & Font'}</span>
              </button>
            )}
            <button
              type="button"
              className="dp-action-btn"
              onClick={() => setRevision((v) => v + 1)}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Ulangi</span>
            </button>
            <button
              type="button"
              className="dp-close-btn"
              onClick={onClose}
              aria-label="Tutup pratinjau"
            >
              <X size={16} aria-hidden="true" />
              <span>Tutup</span>
            </button>
          </div>
        </header>

        <div className={'dp-workspace' + (allowSimulation && simOpen ? ' with-sim' : '')}>
          {allowSimulation && simOpen && (
            <aside className="dp-sim-panel" aria-label="Simulasi nama dan font">
              <div className="dp-sim-head">
                <div>
                  <strong>Coba Simulasi Undangan</strong>
                  <small>Ketik nama Anda dan pilih gaya font — langsung berubah di layar.</small>
                </div>
                <button type="button" className="dp-sim-reset" onClick={resetSimulation} title="Kembalikan contoh awal">
                  <Undo2 size={14} aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="dp-sim-body">
                <div className="dp-sim-group">
                  <span className="dp-sim-label">Pilih Gaya Font</span>
                  <div className="dp-sim-fonts">
                    {(Object.entries(FONT_PRESETS) as [FontPreset, (typeof FONT_PRESETS)[FontPreset]][]).map(([id, preset]) => (
                      <button
                        key={id}
                        type="button"
                        className={'dp-sim-font-btn' + (simFont === id ? ' active' : '')}
                        onClick={() => setSimFont(id)}
                      >
                        <span className="dp-sim-font-title">{preset.name}</span>
                        <span className="dp-sim-font-sample" style={{ fontFamily: preset.script }}>
                          {simGroom || 'Pria'} &amp; {simBride || 'Wanita'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dp-sim-grid">
                  <label>
                    Nama panggilan pria
                    <input value={simGroom} maxLength={40} onChange={(e) => setSimGroom(e.target.value)} placeholder="Arga" />
                  </label>
                  <label>
                    Nama panggilan wanita
                    <input value={simBride} maxLength={40} onChange={(e) => setSimBride(e.target.value)} placeholder="Kirana" />
                  </label>
                </div>

                <label>
                  Nama tamu undangan (di sampul)
                  <input value={simGuest} maxLength={80} onChange={(e) => setSimGuest(e.target.value)} placeholder="Bapak / Ibu Tamu" />
                </label>

                <div className="dp-sim-grid">
                  <label>
                    Nama lengkap pria
                    <input value={simGroomFull} maxLength={80} onChange={(e) => setSimGroomFull(e.target.value)} />
                  </label>
                  <label>
                    Nama lengkap wanita
                    <input value={simBrideFull} maxLength={80} onChange={(e) => setSimBrideFull(e.target.value)} />
                  </label>
                </div>

                <label>
                  Orang tua mempelai pria
                  <input value={simGroomParents} maxLength={120} onChange={(e) => setSimGroomParents(e.target.value)} />
                </label>

                <label>
                  Orang tua mempelai wanita
                  <input value={simBrideParents} maxLength={120} onChange={(e) => setSimBrideParents(e.target.value)} />
                </label>

                <div className="dp-sim-grid">
                  <label>
                    Tanggal pernikahan
                    <input type="date" value={simDate} onChange={(e) => setSimDate(e.target.value)} />
                  </label>
                  <label>
                    Lokasi acara
                    <input value={simVenue} maxLength={140} onChange={(e) => setSimVenue(e.target.value)} />
                  </label>
                </div>
              </div>

              <div className="dp-sim-mobile-foot">
                <button
                  type="button"
                  className="primary-red dp-sim-apply-btn"
                  onClick={() => setSimOpen(false)}
                >
                  Lihat Hasil Preview
                </button>
              </div>
            </aside>
          )}

          <div className={'dp-stage ' + device} ref={stageRef}>
            {device === 'full' ? (
              <div className="dp-full-viewport">
                <WeddingInvitation
                  key={'full:' + revision}
                  preview
                  showcase={showcase}
                  photoScope={photoScope}
                  invitation={effectiveInvitation}
                  music={music}
                  source={source}
                  guest={effectiveGuest}
                />
              </div>
            ) : (
              <div
                className="dp-scale-box"
                style={{
                  width: Math.round((spec.width ?? 390) * scale),
                  height: Math.round((spec.height ?? 844) * scale),
                }}
              >
                <div
                  className={'dp-bezel ' + device}
                  style={{
                    width: spec.width ?? 390,
                    height: spec.height ?? 844,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  {device === 'mobile' && <div className="dp-notch" aria-hidden="true" />}
                  {device === 'desktop' && (
                    <div className="dp-browser-chrome" aria-hidden="true">
                      <span /><span /><span />
                      <div className="dp-browser-url">
                        temuarsa.vercel.app/{effectiveInvitation.slug || 'simulasi-undangan'}
                      </div>
                    </div>
                  )}
                  <div className="dp-viewport">
                    <WeddingInvitation
                      key={device + ':' + revision}
                      preview
                      showcase={showcase}
                      photoScope={photoScope}
                      invitation={effectiveInvitation}
                      music={music}
                      source={source}
                      guest={effectiveGuest}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
