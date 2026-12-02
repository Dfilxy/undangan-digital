'use client'

import { useEffect, useRef, useState } from 'react'
import { playbackOffset, type MusicSettings } from '@/lib/music'

export type AudioSource = { url: string; stored: boolean }

export function useWeddingAudio(source: AudioSource | null, settings: MusicSettings) {
  const ref = useRef<HTMLAudioElement>(null)
  const graph = useRef<{ context: AudioContext; gain: GainNode } | null>(null)
  const frame = useRef(0)
  const level = useRef(0)
  const initialized = useRef(false)
  const attempt = useRef({ id: 0 })
  const nearEnd = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState('')
  const target = settings.volume / 100

  useEffect(() => {
    const element = ref.current
    if (!element || !source?.url) return
    element.src = source.url
    const tokenState = attempt.current
    return () => {
      tokenState.id++
      cancelAnimationFrame(frame.current)
      element.pause()
      element.removeAttribute('src')
      element.load()
      const context = graph.current?.context
      graph.current = null
      if (context && context.state !== 'closed') void context.close().catch(() => {})
    }
  }, [source?.url])

  useEffect(() => {
    if (!ref.current) return
    cancelAnimationFrame(frame.current)
    level.current = target
    if (graph.current) graph.current.gain.gain.value = target
    else ref.current.volume = target
  }, [target])

  function setLevel(value: number) {
    level.current = value
    if (graph.current) graph.current.gain.gain.value = value
    else if (ref.current) ref.current.volume = value
  }

  function ramp(to: number, milliseconds: number, complete?: () => void) {
    cancelAnimationFrame(frame.current)
    const from = level.current
    const start = performance.now()
    function animate(now: number) {
      const progress = Math.min(1, (now - start) / milliseconds)
      setLevel(from + (to - from) * progress)
      if (progress < 1) frame.current = requestAnimationFrame(animate)
      else complete?.()
    }
    frame.current = requestAnimationFrame(animate)
  }

  function seek() {
    const element = ref.current
    if (!element || initialized.current || element.readyState === 0) return
    initialized.current = true
    try { element.currentTime = playbackOffset(settings.start_time, element.duration) } catch {}
  }

  function fail() {
    cancelAnimationFrame(frame.current)
    setPlaying(false)
    setError('Musik tidak dapat diputar. Ketuk tombol putar untuk mencoba lagi.')
  }

  function play() {
    const element = ref.current
    if (!element || !source || !settings.enabled) return
    const token = ++attempt.current.id
    setError('')
    cancelAnimationFrame(frame.current)
    nearEnd.current = false
    if (element.error || !element.getAttribute('src')) {
      element.src = source.url
      initialized.current = false
    }
    if (element.ended) {
      initialized.current = false
      seek()
    }
    // The Web Audio gain supplies volume control on iOS for our CORS-enabled storage.
    if (source.stored && !graph.current && typeof AudioContext === 'function') {
      try {
        const context = new AudioContext()
        const gain = context.createGain()
        element.volume = 1
        context.createMediaElementSource(element).connect(gain).connect(context.destination)
        graph.current = { context, gain }
      } catch {
        // Native playback remains available when the browser lacks Web Audio support.
      }
    }
    if (graph.current && graph.current.context.state !== 'running') void graph.current.context.resume().catch(() => {})
    seek()
    setLevel(settings.fade_in ? 0 : target)
    // Both resume() and play() are invoked directly within the original click.
    void element.play().then(() => {
      if (token !== attempt.current.id) return
      if (settings.fade_in) ramp(target, 1300)
    }).catch(() => {
      if (token === attempt.current.id) fail()
    })
  }

  function pause() {
    const element = ref.current
    if (!element) return
    const token = ++attempt.current.id
    if (settings.fade_out && !element.muted && !element.paused && level.current > 0) {
      ramp(0, 450, () => { if (token === attempt.current.id) element.pause() })
    } else {
      cancelAnimationFrame(frame.current)
      element.pause()
    }
  }

  function timeUpdate() {
    const element = ref.current
    if (!element || !settings.fade_out || settings.loop || element.paused || nearEnd.current) return
    const remaining = element.duration - element.currentTime
    if (remaining > 0 && remaining < 0.85) {
      nearEnd.current = true
      ramp(0, remaining * 1000)
    }
  }

  return {
    ref, play, pause, playing, muted, error, seek, fail, timeUpdate,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    toggleMute: () => {
      const element = ref.current
      if (!element) return
      element.muted = !element.muted
      setMuted(element.muted)
    },
  }
}
