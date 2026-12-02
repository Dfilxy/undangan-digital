'use client'

import { useRef, type CSSProperties, type ReactNode } from 'react'

export function Tilt3D({
  children,
  className = '',
  maxTilt = 10,
  glare = true,
  style,
}: {
  children: ReactNode
  className?: string
  maxTilt?: number
  glare?: boolean
  style?: CSSProperties
}) {
  const ref = useRef<HTMLDivElement>(null)

  function handleMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * maxTilt * 2
    const ry = (px - 0.5) * maxTilt * 2
    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
    el.style.setProperty('--glare-o', '1')
  }

  function handleLeave() {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--glare-o', '0')
  }

  return (
    <div
      ref={ref}
      className={'tilt-3d ' + className}
      style={style}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div className="tilt-3d-inner">
        {children}
        {glare && <span className="tilt-3d-glare" aria-hidden="true" />}
      </div>
    </div>
  )
}
