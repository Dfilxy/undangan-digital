'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import {
  CalendarHeart, Check, ExternalLink, Eye, ImagePlus, Laptop, Maximize2, Music2,
  Palette, Plus, RotateCcw, Save, Send, Smartphone, Tablet, Trash2, UsersRound, X,
} from 'lucide-react'
import { deleteInvitation, saveInvitation } from '@/app/admin/actions'
import { TrackForm } from '@/components/admin/track-form'
import { DevicePreviewModal } from '@/components/wedding/device-preview-modal'
import { WeddingInvitation } from '@/components/wedding/invitation'
import {
  ANONYMOUS_DETAILS, DEFAULT_AMBIENT_AUDIO, DEFAULT_COUPLE_PHOTO,
  FONT_PRESETS, MAX_PHOTO_BYTES, normalizeDetails, PHOTO_FORMATS, photoUrl,
  type FontPreset, type InvitationDetails,
} from '@/lib/invitation-details'
import {
  ACTIVE_TEMPLATE, DEFAULT_MUSIC, durationLabel, FEATURED_TEMPLATES,
  POSITIONS, POSITION_LABELS, type Invitation, type InvitationInput,
  type MusicSettings, type Track,
} from '@/lib/music'

const initialContent: InvitationInput & { details: InvitationDetails } = {
  title: 'Undangan Pernikahan',
  slug: '',
  groom: 'Nama Pria',
  bride: 'Nama Wanita',
  wedding_date: '2027-06-12',
  greeting: 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:',
  venue: 'Pendopo Ageng, Lokasi Acara Anda',
  status: 'draft',
  template: ACTIVE_TEMPLATE,
  details: structuredClone(ANONYMOUS_DETAILS),
}

const steps = [
  { label: 'Tema & Font', icon: Palette },
  { label: 'Mempelai', icon: UsersRound },
  { label: 'Foto & Galeri', icon: ImagePlus },
  { label: 'Acara & Kisah', icon: CalendarHeart },
  { label: 'Musik & Terbit', icon: Music2 },
]

const toggles = {
  enabled: 'Aktifkan musik latar',
  autoplay: 'Putar saat undangan dibuka',
  loop: 'Ulangi lagu',
  fade_in: 'Naikkan volume secara bertahap',
  fade_out: 'Turunkan volume secara bertahap',
  show_player: 'Tampilkan kontrol musik',
} as const

type Values = {
  invitation: InvitationInput & { details: InvitationDetails }
  music: MusicSettings
}

function slugifyText(input: string) {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

async function uploadPhotoFile(file: File, alt: string) {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!Object.hasOwn(PHOTO_FORMATS, ext) || !file.size || file.size > MAX_PHOTO_BYTES) {
    throw new Error('Pilih foto JPG, PNG, atau WebP berukuran maksimal 8 MB.')
  }
  const form = new FormData()
  form.set('file', file)
  form.set('alt', alt)
  const response = await fetch('/api/admin/photos/upload', { method: 'POST', body: form })
  const data = await response.json().catch(() => null) as { photo?: { id: string }; error?: string } | null
  if (!response.ok || !data?.photo?.id) {
    throw new Error(data?.error ?? 'Foto gagal diunggah.')
  }
  return data.photo.id
}

export function InvitationEditor({ original, settings, initialTracks }: {
  original?: Invitation; settings?: MusicSettings; initialTracks: Track[]
}) {
  const router = useRouter()
  const initialFormValues: Values = {
    invitation: original
      ? { ...original, details: normalizeDetails(original.details) }
      : structuredClone(initialContent),
    music: settings ?? DEFAULT_MUSIC,
  }
  const { control, register, setValue, getValues, reset, formState: { isDirty } } = useForm<Values>({
    defaultValues: initialFormValues,
  })
  const eventFields = useFieldArray({ control, name: 'invitation.details.events' })
  const storyFields = useFieldArray({ control, name: 'invitation.details.stories' })
  const giftFields = useFieldArray({ control, name: 'invitation.details.gifts' })

  const invitation = useWatch({ control, name: 'invitation' })
  const music = useWatch({ control, name: 'music' })
  const [tracks, setTracks] = useState(initialTracks)
  const [step, setStep] = useState(0)
  const [adding, setAdding] = useState(false)
  const [sample, setSample] = useState(false)
  const [previewDefaultAudio, setPreviewDefaultAudio] = useState(!settings?.music_id)
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null)
  const [size, setSize] = useState<'mobile' | 'tablet' | 'desktop'>('mobile')
  const [modalOpen, setModalOpen] = useState(false)
  const [revision, setRevision] = useState(0)
  const previewWrap = useRef<HTMLDivElement>(null)
  const previewFrame = useRef<HTMLDivElement>(null)
  const [inlineWidth, setInlineWidth] = useState(390)
  useEffect(() => {
    const el = previewWrap.current
    if (!el) return
    const update = () => setInlineWidth(el.clientWidth || 390)
    update()
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(update)
      ro.observe(el)
      return () => ro.disconnect()
    }
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  useEffect(() => {
    previewFrame.current?.scrollTo({ top: 0 })
  }, [invitation.template, revision, size])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const selected = tracks.find((item) => item.id === music.music_id)
  const isMusicEditorBusy = step === 4 && (adding || sample)
  const previewSource = music.enabled && selected && !isMusicEditorBusy
    ? {
        url: '/api/admin/music/' + selected.id + '?v=' + encodeURIComponent(selected.updated_at),
        stored: !!selected.storage_path,
      }
    : !music.enabled && previewDefaultAudio && !isMusicEditorBusy
      ? { url: DEFAULT_AMBIENT_AUDIO, stored: true }
      : null

  const previewMusic: MusicSettings = !music.enabled && previewDefaultAudio
    ? { ...music, enabled: true, autoplay: true, show_player: true, player_position: 'top-right' }
    : music

  useEffect(() => {
    if (!isDirty) return
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [isDirty])

  function selectTrack(id: string | null) {
    setSample(false)
    setValue('music.music_id', id, { shouldDirty: true })
    setValue('music.start_time', 0, { shouldDirty: true })
    if (!id) setValue('music.enabled', false, { shouldDirty: true })
    else setPreviewDefaultAudio(false)
  }

  async function handleSinglePhotoUpload(
    slot: 'hero_photo_id' | 'groom_photo_id' | 'bride_photo_id',
    alt: string,
    file: File | undefined,
  ) {
    if (!file) return
    setUploadingSlot(slot)
    setMessage('')
    try {
      const id = await uploadPhotoFile(file, alt)
      setValue(`invitation.details.${slot}`, id, { shouldDirty: true })
      setMessage('Foto berhasil diunggah. Klik Simpan untuk menyimpan perubahan.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Foto gagal diunggah.')
    } finally {
      setUploadingSlot(null)
    }
  }

  async function handleGalleryUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    const current = getValues('invitation.details.gallery_photo_ids') ?? []
    const remaining = Math.max(0, 12 - current.length)
    if (remaining === 0) {
      setMessage('Maksimal 12 foto di galeri.')
      return
    }
    setUploadingSlot('gallery')
    setMessage('')
    try {
      const uploaded: string[] = []
      for (const file of Array.from(files).slice(0, remaining)) {
        const id = await uploadPhotoFile(file, 'Foto galeri undangan')
        uploaded.push(id)
      }
      setValue('invitation.details.gallery_photo_ids', [...current, ...uploaded], { shouldDirty: true })
      setMessage(`${uploaded.length} foto ditambahkan ke galeri.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sebagian foto gagal diunggah.')
    } finally {
      setUploadingSlot(null)
    }
  }

  function removeGalleryPhoto(targetId: string) {
    const current = getValues('invitation.details.gallery_photo_ids') ?? []
    setValue(
      'invitation.details.gallery_photo_ids',
      current.filter((id) => id !== targetId),
      { shouldDirty: true },
    )
  }

  async function save(status: InvitationInput['status']) {
    setBusy(true)
    setMessage('')
    try {
      const values = getValues()
      const rawSlug = values.invitation.slug.trim()
      const cleanSlug = slugifyText(rawSlug || `${values.invitation.groom}-${values.invitation.bride}`)
      if (cleanSlug && cleanSlug !== values.invitation.slug) {
        setValue('invitation.slug', cleanSlug, { shouldDirty: true })
      }
      const content = {
        ...values.invitation,
        slug: cleanSlug,
        template: values.invitation.template || ACTIVE_TEMPLATE,
        status,
      }
      const result = await saveInvitation(original?.id ?? null, content, values.music)
      if (!result.id) { setMessage(result.error ?? 'Undangan tidak dapat disimpan.'); return }
      reset({ invitation: content, music: values.music })
      setMessage(status === 'published' ? 'Undangan berhasil diterbitkan!' : 'Perubahan tersimpan.')
      if (!original) router.replace('/admin/undangan/' + result.id)
      router.refresh()
    } catch { setMessage('Undangan tidak dapat disimpan. Coba lagi.') }
    finally { setBusy(false) }
  }

  const details = invitation.details ?? ANONYMOUS_DETAILS
  const activeFont: FontPreset = details.font_preset ?? 'keraton-klasik'
  const heroPreview = photoUrl(details.hero_photo_id, { admin: true }) ?? DEFAULT_COUPLE_PHOTO
  const groomPreview = photoUrl(details.groom_photo_id, { admin: true }) ?? DEFAULT_COUPLE_PHOTO
  const bridePreview = photoUrl(details.bride_photo_id, { admin: true }) ?? DEFAULT_COUPLE_PHOTO

  return (
    <div className="editor-workspace">
      <div className="editor-topbar">
        <div className="editor-topbar-info">
          <span className={'status-pill ' + (original?.status ?? 'draft')}>
            {original?.status === 'published' ? 'Terbit' : original?.status === 'archived' ? 'Arsip' : 'Draf'}
          </span>
          {isDirty && <span className="dirty-pill">Belum disimpan</span>}
          {message && <span className="status-toast" role="status">{message}</span>}
        </div>
        <div className="editor-topbar-actions">
          <button type="button" className="secondary compact" onClick={() => setModalOpen(true)}>
            <Eye size={15} aria-hidden="true" />
            <span>Preview HP / Tablet / Laptop</span>
          </button>
          {original?.status === 'published' && (
            <>
              <a className="button secondary compact" href={'/' + original.slug} target="_blank" rel="noreferrer">
                <ExternalLink size={15} aria-hidden="true" />
                <span>Lihat Publik</span>
              </a>
              <a className="button secondary compact" href={'/' + original.slug + '/sebar'} target="_blank" rel="noreferrer">
                <UsersRound size={15} aria-hidden="true" />
                <span>Alat Sebar Tamu</span>
              </a>
            </>
          )}
          {original && (
            <button type="button" className="secondary compact" disabled={busy} onClick={() => save(original.status)}>
              <Save size={15} aria-hidden="true" />
              <span>Simpan</span>
            </button>
          )}
          {(!original || original.status !== 'draft') && (
            <button type="button" className="secondary compact" disabled={busy} onClick={() => save('draft')}>
              {original?.status === 'published' ? 'Tarik Publikasi' : 'Simpan Draf'}
            </button>
          )}
          {original?.status !== 'published' && (
            <button type="button" className="compact primary-red" disabled={busy} onClick={() => save('published')}>
              <Send size={15} aria-hidden="true" />
              <span>Terbitkan</span>
            </button>
          )}
        </div>
      </div>

      <div className="studio-grid">
        <div className="stack">
          <nav aria-label="Langkah penyuntingan" className="editor-stepper">
            {steps.map((item, index) => {
              const Icon = item.icon
              const current = index === step
              return (
                <button
                  type="button"
                  key={item.label}
                  aria-current={current ? 'step' : undefined}
                  className={'stepper-pill' + (current ? ' active' : '')}
                  onClick={() => setStep(index)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          <fieldset className="editor-card stack" disabled={busy}>
            <div className="editor-card-head">
              <span className="editor-step-badge">Langkah {step + 1} dari {steps.length}</span>
              <h2>{steps[step].label}</h2>
            </div>

            {step === 0 && <>
              <div className="theme-banner">
                <input type="radio" value={ACTIVE_TEMPLATE} defaultChecked {...register('invitation.template')} className="sr-only" />
                <div>
                  <span className="theme-tag">Template Undangan Aktif</span>
                  <strong>{FEATURED_TEMPLATES[ACTIVE_TEMPLATE].name}</strong>
                  <small>{FEATURED_TEMPLATES[ACTIVE_TEMPLATE].detail}</small>
                </div>
              </div>

              <div className="stack" style={{ gap: '.6rem' }}>
                <div className="section-label-row">
                  <strong>Pilih Gaya Font Undangan</strong>
                  <small>Langsung berubah di pratinjau</small>
                </div>
                <div className="font-picker-grid">
                  {(Object.entries(FONT_PRESETS) as [FontPreset, (typeof FONT_PRESETS)[FontPreset]][]).map(([id, preset]) => {
                    const isSelected = activeFont === id
                    return (
                      <button
                        type="button"
                        key={id}
                        className={'font-card' + (isSelected ? ' selected' : '')}
                        onClick={() => setValue('invitation.details.font_preset', id, { shouldDirty: true })}
                        aria-pressed={isSelected}
                      >
                        <div className="font-card-top">
                          <span className="font-card-name">{preset.name}</span>
                          {isSelected && <span className="font-check"><Check size={13} /></span>}
                        </div>
                        <span className="font-card-preview" style={{ fontFamily: preset.script }}>
                          {invitation.groom || 'Nama Pria'} &amp; {invitation.bride || 'Nama Wanita'}
                        </span>
                        <small>{preset.vibe}</small>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="field-grid">
                <label>
                  Judul undangan
                  <input maxLength={150} {...register('invitation.title')} placeholder="Undangan Pernikahan" />
                </label>
                <label>
                  Slug URL publik
                  <input placeholder="misal: arga-kirana" maxLength={80} {...register('invitation.slug')} />
                  <small>Tautan: /{invitation.slug || 'slug-anda'}</small>
                </label>
              </div>
              <div className="field-grid">
                <label>
                  Tanggal pernikahan utama
                  <input type="date" {...register('invitation.wedding_date')} />
                </label>
                <label>
                  Lokasi acara utama
                  <input maxLength={240} {...register('invitation.venue')} placeholder="Pendopo Ageng, Yogyakarta" />
                </label>
              </div>
            </>}

            {step === 1 && <>
              <label>
                Salam / Basmalah (opsional)
                <input maxLength={160} {...register('invitation.details.bismillah')} />
                <small>Kosongkan jika tidak ingin menampilkan teks Arab di atas pembuka.</small>
              </label>
              <label>
                Ucapan pembuka
                <textarea maxLength={2000} {...register('invitation.greeting')} />
              </label>
              <div className="subpanel">
                <h3>Mempelai Pria</h3>
                <div className="field-grid">
                  <label>
                    Nama panggilan (di sampul)
                    <input maxLength={100} {...register('invitation.groom')} placeholder="Nama Pria" />
                  </label>
                  <label>
                    Nama lengkap
                    <input maxLength={150} {...register('invitation.details.groom_full_name')} placeholder="Nama Lengkap Pria" />
                  </label>
                </div>
                <label>
                  Keterangan orang tua
                  <input maxLength={240} {...register('invitation.details.groom_parents')} placeholder="Putra dari Bapak ... & Ibu ..." />
                </label>
              </div>
              <div className="subpanel">
                <h3>Mempelai Wanita</h3>
                <div className="field-grid">
                  <label>
                    Nama panggilan (di sampul)
                    <input maxLength={100} {...register('invitation.bride')} placeholder="Nama Wanita" />
                  </label>
                  <label>
                    Nama lengkap
                    <input maxLength={150} {...register('invitation.details.bride_full_name')} placeholder="Nama Lengkap Wanita" />
                  </label>
                </div>
                <label>
                  Keterangan orang tua
                  <input maxLength={240} {...register('invitation.details.bride_parents')} placeholder="Putri dari Bapak ... & Ibu ..." />
                </label>
              </div>
            </>}

            {step === 2 && <>
              <p><small>Format JPG, PNG, atau WebP (maks. 8 MB per foto). Slot yang kosong otomatis memakai foto bawaan template.</small></p>
              <div className="photo-slot-grid">
                {([
                  ['hero_photo_id', 'Foto Sampul / Hero', heroPreview, !!details.hero_photo_id],
                  ['groom_photo_id', 'Potret Mempelai Pria', groomPreview, !!details.groom_photo_id],
                  ['bride_photo_id', 'Potret Mempelai Wanita', bridePreview, !!details.bride_photo_id],
                ] as const).map(([slot, label, src, isCustom]) => (
                  <div className="photo-slot" key={slot}>
                    <strong>{label}</strong>
                    <div className="photo-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={label} />
                      <span className="photo-badge">{isCustom ? 'Foto unggahan' : 'Foto bawaan'}</span>
                    </div>
                    <div className="actions">
                      <label className="upload-btn">
                        <ImagePlus size={15} aria-hidden="true" />
                        <span>{uploadingSlot === slot ? 'Mengunggah…' : 'Unggah foto'}</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp"
                          disabled={uploadingSlot !== null}
                          onChange={(e) => {
                            void handleSinglePhotoUpload(slot, label, e.target.files?.[0])
                            e.target.value = ''
                          }}
                        />
                      </label>
                      {isCustom && (
                        <button
                          type="button"
                          className="secondary compact"
                          onClick={() => setValue(`invitation.details.${slot}`, null, { shouldDirty: true })}
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="subpanel">
                <div className="subpanel-head">
                  <h3>Galeri Cerita Kami ({details.gallery_photo_ids.length}/12)</h3>
                  <label className="upload-btn">
                    <ImagePlus size={15} aria-hidden="true" />
                    <span>{uploadingSlot === 'gallery' ? 'Mengunggah…' : 'Tambah foto'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      multiple
                      disabled={uploadingSlot !== null || details.gallery_photo_ids.length >= 12}
                      onChange={(e) => {
                        void handleGalleryUpload(e.target.files)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
                {details.gallery_photo_ids.length === 0 ? (
                  <small>Belum ada foto galeri unggahan. Template menampilkan 3 tampilan foto bawaan sampai Anda mengunggah foto sendiri.</small>
                ) : (
                  <div className="gallery-manager-grid">
                    {details.gallery_photo_ids.map((photoId, idx) => (
                      <div className="gallery-thumb-card" key={photoId}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photoUrl(photoId, { admin: true }) ?? DEFAULT_COUPLE_PHOTO} alt={`Galeri ${idx + 1}`} />
                        <button
                          type="button"
                          className="gallery-thumb-remove"
                          aria-label={`Hapus foto galeri ${idx + 1}`}
                          onClick={() => removeGalleryPhoto(photoId)}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>}

            {step === 3 && <>
              <div className="subpanel">
                <div className="subpanel-head">
                  <h3>Rangkaian Acara</h3>
                  {eventFields.fields.length < 6 && (
                    <button
                      type="button"
                      className="secondary compact"
                      onClick={() => eventFields.append({ title: 'Acara Tambahan', date: '', time: 'Pukul 10.00 WIB', location: invitation.venue, maps_url: '' })}
                    >
                      <Plus size={15} aria-hidden="true" /> Tambah acara
                    </button>
                  )}
                </div>
                {eventFields.fields.map((field, index) => (
                  <div className="panel stack" key={field.id}>
                    <div className="subpanel-head">
                      <strong>Acara {index + 1}</strong>
                      <button type="button" className="danger compact" onClick={() => eventFields.remove(index)}>
                        <Trash2 size={14} aria-hidden="true" /> Hapus
                      </button>
                    </div>
                    <div className="field-grid">
                      <label>Nama acara<input maxLength={100} {...register(`invitation.details.events.${index}.title`)} /></label>
                      <label>Waktu<input maxLength={80} {...register(`invitation.details.events.${index}.time`)} placeholder="Pukul 08.00 WIB" /></label>
                    </div>
                    <div className="field-grid">
                      <label>Tanggal khusus (opsional)<input type="date" {...register(`invitation.details.events.${index}.date`)} /></label>
                      <label>Lokasi acara<input maxLength={240} {...register(`invitation.details.events.${index}.location`)} /></label>
                    </div>
                    <label>
                      Tautan Google Maps (opsional, HTTPS)
                      <input type="url" maxLength={2048} {...register(`invitation.details.events.${index}.maps_url`)} placeholder="https://maps.google.com/..." />
                    </label>
                  </div>
                ))}
              </div>

              <div className="subpanel">
                <div className="subpanel-head">
                  <h3>Perjalanan Kami</h3>
                  {storyFields.fields.length < 8 && (
                    <button
                      type="button"
                      className="secondary compact"
                      onClick={() => storyFields.append({ title: 'Momen Baru', date: '2026', description: '' })}
                    >
                      <Plus size={15} aria-hidden="true" /> Tambah kisah
                    </button>
                  )}
                </div>
                <label>
                  Subjudul kisah
                  <input maxLength={240} {...register('invitation.details.story_subtitle')} />
                </label>
                {storyFields.fields.map((field, index) => (
                  <div className="panel stack" key={field.id}>
                    <div className="subpanel-head">
                      <strong>Kisah {index + 1}</strong>
                      <button type="button" className="danger compact" onClick={() => storyFields.remove(index)}>
                        <Trash2 size={14} aria-hidden="true" /> Hapus
                      </button>
                    </div>
                    <div className="field-grid">
                      <label>Judul momen<input maxLength={80} {...register(`invitation.details.stories.${index}.title`)} /></label>
                      <label>Bulan / Tahun<input maxLength={40} {...register(`invitation.details.stories.${index}.date`)} placeholder="Jan 2022" /></label>
                    </div>
                    <label>Deskripsi<textarea maxLength={500} {...register(`invitation.details.stories.${index}.description`)} /></label>
                  </div>
                ))}
              </div>

              <div className="subpanel">
                <div className="subpanel-head">
                  <h3>Hadiah Pernikahan &amp; Penutup</h3>
                  {giftFields.fields.length < 4 && (
                    <button
                      type="button"
                      className="secondary compact"
                      onClick={() => giftFields.append({ bank: 'BCA', number: '', holder: '' })}
                    >
                      <Plus size={15} aria-hidden="true" /> Tambah rekening
                    </button>
                  )}
                </div>
                <label>
                  Pesan hadiah pernikahan
                  <textarea maxLength={500} {...register('invitation.details.gift_note')} />
                </label>
                {giftFields.fields.map((field, index) => (
                  <div className="panel stack" key={field.id}>
                    <div className="subpanel-head">
                      <strong>Rekening / Dompet Digital {index + 1}</strong>
                      <button type="button" className="danger compact" onClick={() => giftFields.remove(index)}>
                        <Trash2 size={14} aria-hidden="true" /> Hapus
                      </button>
                    </div>
                    <div className="field-grid">
                      <label>Bank / E-Wallet<input maxLength={80} {...register(`invitation.details.gifts.${index}.bank`)} placeholder="BCA / Mandiri / DANA" /></label>
                      <label>Nomor rekening<input maxLength={80} {...register(`invitation.details.gifts.${index}.number`)} /></label>
                    </div>
                    <label>Atas nama<input maxLength={120} {...register(`invitation.details.gifts.${index}.holder`)} placeholder="a.n. Nama Mempelai" /></label>
                  </div>
                ))}
                <label>
                  Kalimat penutup
                  <textarea maxLength={500} {...register('invitation.details.closing_text')} />
                </label>
              </div>
            </>}

            {step === 4 && <>
              <label>
                Lagu dari pustaka musik
                <select value={music.music_id ?? ''} onChange={(event) => selectTrack(event.target.value || null)}>
                  <option value="">Tanpa lagu khusus</option>
                  {tracks.map((track) => (
                    <option value={track.id} key={track.id}>
                      {track.title}{track.artist ? ' · ' + track.artist : ''}
                    </option>
                  ))}
                </select>
              </label>
              {!selected && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={previewDefaultAudio}
                    onChange={(e) => setPreviewDefaultAudio(e.target.checked)}
                  />
                  Putar instrumen Jawa bawaan di pratinjau
                </label>
              )}
              <div className="actions">
                {selected && (
                  <button className="secondary compact" type="button" onClick={() => { setAdding(false); setSample(!sample) }}>
                    {sample ? 'Tutup pratinjau audio' : 'Pratinjau audio'}
                  </button>
                )}
                <button className="secondary compact" type="button" onClick={() => { setSample(false); setAdding(!adding) }}>
                  {adding ? 'Tutup unggahan' : 'Unggah atau tautkan lagu'}
                </button>
              </div>
              {selected && <small>Durasi {durationLabel(selected.duration_seconds)}</small>}
              {sample && selected && (
                <audio
                  key={selected.id}
                  controls
                  preload="metadata"
                  src={'/api/admin/music/' + selected.id + '?v=' + encodeURIComponent(selected.updated_at)}
                  onError={() => setMessage('Audio tidak dapat diputar di peramban ini.')}
                />
              )}
              <div className="toggle-grid">
                {Object.entries(toggles).map(([field, label]) => (
                  <label key={field} className="check">
                    <input
                      type="checkbox"
                      disabled={field === 'enabled' && !selected}
                      {...register(('music.' + field) as `music.${keyof typeof toggles}`)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="field-grid">
                <label>
                  Volume bawaan · {music.volume}%
                  <input type="range" min="0" max="100" {...register('music.volume', { valueAsNumber: true })} />
                </label>
                <label>
                  Mulai pada detik
                  <input type="number" min="0" max="86400" step="0.001" {...register('music.start_time', { valueAsNumber: true })} />
                </label>
              </div>
              <label>
                Posisi kontrol musik
                <select {...register('music.player_position')}>
                  {POSITIONS.map((position, index) => (
                    <option key={position} value={position}>{POSITION_LABELS[index]}</option>
                  ))}
                </select>
              </label>
              {music.enabled && !music.autoplay && !music.show_player && (
                <p className="notice">Pengunjung tidak memiliki tombol untuk memulai musik dengan kombinasi ini.</p>
              )}
              <div className="subpanel">
                <h3>Ringkasan Undangan</h3>
                <p><strong>{invitation.title || 'Undangan Pernikahan'}</strong> · {invitation.groom} &amp; {invitation.bride}</p>
                <p>Gaya font: <strong>{FONT_PRESETS[activeFont].name}</strong></p>
                <p>Tautan: <code>/{invitation.slug || 'slug-undangan'}</code></p>
                <p>{music.enabled && selected ? 'Musik latar · ' + selected.title : 'Musik latar belum dipilih dari pustaka'}</p>
              </div>
              {original && (
                <div className="danger-zone">
                  <div>
                    <strong>Hapus Undangan</strong>
                    <small>Tindakan ini menghapus undangan secara permanen.</small>
                  </div>
                  <button
                    type="button"
                    className="danger compact"
                    disabled={busy}
                    onClick={async () => {
                      if (!window.confirm('Hapus undangan ini secara permanen?')) return
                      setBusy(true)
                      try {
                        const result = await deleteInvitation(original.id)
                        if (result.error) setMessage(result.error)
                        else router.replace('/admin/undangan')
                      } catch { setMessage('Undangan tidak dapat dihapus. Coba lagi.') }
                      finally { setBusy(false) }
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              )}
            </>}

            <div className="editor-card-foot">
              {step > 0 ? (
                <button type="button" className="secondary" onClick={() => setStep(step - 1)}>Kembali</button>
              ) : <span />}
              {step < steps.length - 1 && (
                <button type="button" onClick={() => setStep(step + 1)}>Lanjutkan →</button>
              )}
            </div>
          </fieldset>

          {step === 4 && adding && (
            <TrackForm
              onClose={() => setAdding(false)}
              onSaved={(track, warning) => {
                setTracks((items) => [track, ...items])
                selectTrack(track.id)
                setValue('music.enabled', true, { shouldDirty: true })
                setMessage(warning ?? 'Lagu ditambahkan ke pustaka dan dipilih.')
                setAdding(false)
              }}
            />
          )}
        </div>

        <aside className="preview stack" ref={previewWrap}>
          <div className="preview-toolbar">
            <div className="device-toggle" role="group" aria-label="Ukuran pratinjau">
              {([
                ['mobile', 'HP', Smartphone],
                ['tablet', 'Tablet', Tablet],
                ['desktop', 'Laptop', Laptop],
              ] as const).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  className={'device-btn' + (size === key ? ' active' : '')}
                  onClick={() => setSize(key)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <div className="actions" style={{ gap: '.4rem' }}>
              <button type="button" className="secondary compact" onClick={() => setRevision(revision + 1)}>
                <RotateCcw size={14} aria-hidden="true" />
                <span>Ulangi</span>
              </button>
              <button type="button" className="compact" onClick={() => setModalOpen(true)}>
                <Maximize2 size={14} aria-hidden="true" />
                <span>Preview Penuh</span>
              </button>
            </div>
          </div>

          {(() => {
            const targetW = size === 'mobile' ? 390 : size === 'tablet' ? 768 : 1280
            const targetH = size === 'mobile' ? 680 : size === 'tablet' ? 920 : 800
            const availW = Math.max(260, inlineWidth - (size === 'mobile' ? 22 : 6))
            const scale = Math.min(1, availW / targetW)
            const previewInvitation = {
              ...invitation,
              bride: invitation.bride || 'Nama Wanita',
              groom: invitation.groom || 'Nama Pria',
            }
            return (
              <>
                <div className="preview-dim-meta">
                  <span>
                    {size === 'mobile' ? 'Ukuran HP · 390 px' : size === 'tablet' ? 'Ukuran Tablet · 768 px' : 'Ukuran Laptop · 1280 px'}
                    {scale < 1 ? ` (skala ${Math.round(scale * 100)}%)` : ''}
                  </span>
                </div>
                <div className={'preview-stage ' + size}>
                  {size === 'mobile' && <div className="editor-phone-notch" aria-hidden="true" />}
                  <div
                    className="preview-scale-shell"
                    style={{
                      width: Math.round(targetW * scale),
                      height: Math.round(targetH * scale),
                    }}
                  >
                    <div
                      className={'preview-frame ' + size}
                      ref={previewFrame}
                      style={{
                        width: targetW,
                        height: targetH,
                        transform: `scale(${scale})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <WeddingInvitation
                        key={invitation.template + ':' + revision + ':' + size}
                        preview
                        photoScope={{ admin: true }}
                        invitation={previewInvitation}
                        music={previewMusic}
                        source={modalOpen ? null : previewSource}
                        guest="Bapak / Ibu Tamu Undangan"
                      />
                    </div>
                  </div>
                </div>
                <DevicePreviewModal
                  key={size + ':' + String(modalOpen)}
                  open={modalOpen}
                  onClose={() => setModalOpen(false)}
                  initialDevice={size}
                  invitation={previewInvitation}
                  music={previewMusic}
                  source={previewSource}
                  photoScope={{ admin: true }}
                  guest="Bapak / Ibu Tamu Undangan"
                />
              </>
            )
          })()}
        </aside>
      </div>
    </div>
  )
}
