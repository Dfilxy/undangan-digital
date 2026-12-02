'use client'

import { useEffect, useRef, useState } from 'react'
import { AdminHeader } from './admin-header'
import { AdminSidebar } from './admin-sidebar'

const DEFAULT_WIDTH = 264
const MIN_WIDTH = 200
const MAX_WIDTH = 340
const SNAP_CLOSE_WIDTH = 135
const STORAGE_KEY_WIDTH = 'vowara_admin_sidebar_w'
const STORAGE_KEY_COLLAPSED = 'vowara_admin_sidebar_collapsed'

export function AdminShell({
  email,
  logoutAction,
  children,
}: {
  email: string
  logoutAction: () => Promise<void>
  children: React.ReactNode
}) {
  const [width, setWidth] = useState(DEFAULT_WIDTH)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const startXRef = useRef(0)
  const startWRef = useRef(DEFAULT_WIDTH)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const savedW = Number(window.localStorage.getItem(STORAGE_KEY_WIDTH))
        if (Number.isFinite(savedW) && savedW >= MIN_WIDTH && savedW <= MAX_WIDTH) {
          setWidth(savedW)
        }
        if (window.localStorage.getItem(STORAGE_KEY_COLLAPSED) === '1') {
          setCollapsed(true)
        }
      } catch {
        // Ignore storage access errors
      }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    if (!dragging) return
    const onPointerMove = (event: PointerEvent) => {
      const next = startWRef.current + (event.clientX - startXRef.current)
      if (next < SNAP_CLOSE_WIDTH) {
        setCollapsed(true)
        return
      }
      setCollapsed(false)
      const clamped = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(next)))
      setWidth(clamped)
    }
    const onPointerUp = () => {
      setDragging(false)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [dragging])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_WIDTH, String(width))
      window.localStorage.setItem(STORAGE_KEY_COLLAPSED, collapsed ? '1' : '0')
    } catch {
      // Ignore storage errors
    }
  }, [width, collapsed])

  function handleToggle() {
    if (typeof window !== 'undefined' && window.innerWidth <= 860) {
      setMobileOpen((v) => !v)
      return
    }
    setCollapsed((v) => !v)
  }

  function handleResizeStart(event: React.PointerEvent<HTMLDivElement>) {
    if (typeof window !== 'undefined' && window.innerWidth <= 860) return
    event.preventDefault()
    startXRef.current = event.clientX
    startWRef.current = collapsed ? 0 : width
    setDragging(true)
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
  }

  function handleResizeReset() {
    setCollapsed(false)
    setWidth(DEFAULT_WIDTH)
  }

  return (
    <div
      className={
        'admin-shell'
        + (collapsed ? ' is-collapsed' : '')
        + (mobileOpen ? ' is-mobile-open' : '')
        + (dragging ? ' is-dragging' : '')
      }
      style={{ '--sidebar-w': `${width}px` } as React.CSSProperties}
    >
      {mobileOpen && (
        <div
          className="studio-mobile-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="studio-sidebar-slot">
        <AdminSidebar
          email={email}
          onNavigate={() => setMobileOpen(false)}
        />
        <div
          className="studio-resize-handle"
          role="separator"
          aria-orientation="vertical"
          aria-label="Geser untuk mengubah lebar sidebar (klik dua kali untuk reset)"
          title="Geser kiri/kanan untuk ubah lebar · Klik dua kali untuk reset"
          onPointerDown={handleResizeStart}
          onDoubleClick={handleResizeReset}
        />
      </div>

      <div className="admin-body">
        <AdminHeader
          sidebarCollapsed={collapsed}
          mobileOpen={mobileOpen}
          onToggleSidebar={handleToggle}
          logoutAction={logoutAction}
        />
        <main className="admin-main">{children}</main>
      </div>
    </div>
  )
}
