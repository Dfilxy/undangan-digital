'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Disc3, Music2, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { FONT_PRESETS, normalizeDetails } from '@/lib/invitation-details'
import { type InvitationInput, type MusicSettings } from '@/lib/music'
import { JavaneseCover, JavaneseDetails, type PhotoScope } from './javanese'
import { useWeddingAudio, type AudioSource } from './use-wedding-audio'

export function WeddingInvitation(props: {
  invitation: InvitationInput; music: MusicSettings; source: AudioSource | null; guest?: string; preview?: boolean; showcase?: boolean; photoScope?: PhotoScope
}) {
  // Preserve the audio element through template, text and section updates. A new
  // source remounts the player so the old file and its audio graph are released.
  return <InvitationExperience key={props.source?.url ?? 'no-track'} {...props} />
}

function InvitationExperience({ invitation, music, source, guest, preview, showcase, photoScope }: {
  invitation: InvitationInput; music: MusicSettings; source: AudioSource | null; guest?: string; preview?: boolean; showcase?: boolean; photoScope?: PhotoScope
}) {
  const [opened, setOpened] = useState(false)
  const content = useRef<HTMLElement | null>(null)
  const Content = preview ? 'div' : 'main'
  const javanese = invitation.template === 'javanese-heritage'
  const details = normalizeDetails(invitation.details)
  const font = FONT_PRESETS[details.font_preset] ?? FONT_PRESETS['keraton-klasik']
  const fontVars = {
    '--font-script': font.script,
    '--font-heading': font.heading,
    '--font-body': font.body,
  } as CSSProperties
  const resolvedScope: PhotoScope = photoScope ?? (showcase ? { showcase: true } : preview ? { admin: true } : { slug: invitation.slug })
  useEffect(() => {
    if (opened) content.current?.focus({ preventScroll: true })
  }, [opened])
  const { ref: audioRef, play, pause, playing, muted, error, seek, fail, timeUpdate,
    onPlay, onPause, toggleMute } = useWeddingAudio(source, music)
  const date = new Date(invitation.wedding_date + 'T00:00:00Z')
  const validDate = Number.isFinite(date.getTime())
  const dateLabel = validDate ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'UTC' }).format(date) : null
  const hasMusic = Boolean(music.enabled && source)
  const names = invitation.groom + ' & ' + invitation.bride

  function open() {
    if (hasMusic && music.autoplay) play()
    setOpened(true)
  }

  return <div
    className={
      'wedding ' + invitation.template
      + ' font-' + details.font_preset
      + (preview ? ' wedding-preview' : '')
      + (opened ? ' is-opened' : ' is-closed')
    }
    style={fontVars}
  >
    {source && <audio ref={audioRef} preload="none" playsInline loop={music.loop}
      crossOrigin={source.stored ? 'anonymous' : undefined} onLoadedMetadata={seek}
      onPlay={onPlay} onPause={onPause} onEnded={onPause}
      onTimeUpdate={timeUpdate} onError={fail} />}
    <section className={'cover' + (opened ? ' cover-open' : '')} aria-hidden={opened || undefined} inert={opened}>
      {javanese && hasMusic && music.show_player && !opened && (
        <button
          type="button"
          className="java-cover-music"
          aria-label={playing ? 'Jeda musik' : 'Putar musik'}
          onClick={playing ? pause : play}
        >
          <Music2 size={18} className={playing && !muted ? 'spinning-slow' : undefined} aria-hidden="true" />
        </button>
      )}
      {javanese ? <JavaneseCover invitation={invitation} dateLabel={dateLabel} guest={guest} open={open} photoScope={resolvedScope} /> : <>
      <div className="cover-decoration" aria-hidden="true" />
      <div className="cover-copy">
        <p>{invitation.title || 'Undangan Pernikahan'}</p>
        <h1>{names}</h1>
        {dateLabel && <time dateTime={invitation.wedding_date}>{dateLabel}</time>}
        <p className="guest">Kepada Yth. {guest || 'Bapak / Ibu / Saudara/i'}</p>
        <button type="button" onClick={open}>Buka Undangan</button>
      </div>
      </>}
    </section>
    {opened && <>
      <Content className="wedding-content" tabIndex={-1} ref={(element) => { content.current = element }}>
        {javanese ? <JavaneseDetails invitation={invitation} dateLabel={dateLabel} photoScope={resolvedScope} /> : <>
        <section className="welcome"><p>{invitation.title}</p><h1>{names}</h1>
          {invitation.greeting && <p>{invitation.greeting}</p>}
        </section>
        {(dateLabel || invitation.venue) && <section className="ceremony">
          <h2>Hari Pernikahan</h2>
          {dateLabel && <time dateTime={invitation.wedding_date}>{dateLabel}</time>}
          {invitation.venue && <p>{invitation.venue}</p>}
        </section>}
        <footer><p>Terima kasih atas doa dan kehadiran Anda.</p><strong>{names}</strong></footer>
        </>}
      </Content>
      {hasMusic && music.show_player && <div className={'music-control ' + music.player_position} role="group" aria-label="Pengaturan musik latar">
        <Disc3 aria-hidden="true" className={playing && !muted ? 'vinyl spinning' : 'vinyl'} size={18} />
        <button type="button" aria-label={playing ? 'Jeda musik' : 'Putar musik'}
          onClick={playing ? pause : play}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>
        <button type="button" aria-label={muted ? 'Nyalakan suara musik' : 'Bisukan musik'}
          aria-pressed={muted} onClick={toggleMute}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
      </div>}
      {hasMusic && error && <div className="music-error" role="status">
        {error}
        {!music.show_player && <button type="button" onClick={play}>Coba putar musik</button>}
      </div>}
    </>}
  </div>
}
