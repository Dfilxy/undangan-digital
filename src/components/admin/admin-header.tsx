'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, ExternalLink, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'

function getBreadcrumb(pathname: string): { section: string; detail?: string } {
  if (pathname === '/admin' || pathname === '/admin/dashboard') return { section: 'Dashboard' }
  if (pathname === '/admin/undangan') return { section: 'Undangan' }
  if (pathname === '/admin/undangan/baru') return { section: 'Undangan', detail: 'Buat Undangan' }
  if (pathname.startsWith('/admin/undangan/')) return { section: 'Undangan', detail: 'Sunting Undangan' }
  if (pathname.startsWith('/admin/media')) return { section: 'Pustaka Media' }
  if (pathname.startsWith('/admin/musik')) return { section: 'Pustaka Musik' }
  return { section: 'Dashboard' }
}

export function AdminHeader({
  sidebarCollapsed,
  mobileOpen,
  onToggleSidebar,
  logoutAction,
}: {
  sidebarCollapsed: boolean
  mobileOpen: boolean
  onToggleSidebar: () => void
  logoutAction: () => Promise<void>
}) {
  const pathname = usePathname()
  const crumb = getBreadcrumb(pathname)
  const isClosed = sidebarCollapsed && !mobileOpen

  return (
    <header className="admin-header">
      <div className="admin-header-left">
        <button
          type="button"
          className="admin-sidebar-toggle"
          onClick={onToggleSidebar}
          aria-label={isClosed ? 'Buka sidebar' : 'Geser tutup sidebar'}
          title={isClosed ? 'Buka sidebar' : 'Geser tutup sidebar'}
        >
          {isClosed ? <PanelLeftOpen size={17} aria-hidden="true" /> : <PanelLeftClose size={17} aria-hidden="true" />}
        </button>

        <nav className="admin-breadcrumb" aria-label="Breadcrumb">
          <Link href="/admin/dashboard" className="admin-crumb-root">Temuarsa Console</Link>
          <ChevronRight size={14} className="admin-crumb-sep" aria-hidden="true" />
          {crumb.detail ? (
            <>
              <Link href="/admin/undangan" className="admin-crumb-parent">{crumb.section}</Link>
              <ChevronRight size={14} className="admin-crumb-sep" aria-hidden="true" />
              <span className="admin-crumb-current">{crumb.detail}</span>
            </>
          ) : (
            <span className="admin-crumb-current">{crumb.section}</span>
          )}
        </nav>
      </div>

      <div className="admin-header-right">
        <span className="admin-live-pill">
          <i aria-hidden="true" />
          <span>Studio Aktif</span>
        </span>
        <Link href="/" target="_blank" className="admin-head-btn secondary">
          <ExternalLink size={14} aria-hidden="true" />
          <span>Portal Publik</span>
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="admin-head-btn primary">
            <LogOut size={14} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </form>
      </div>
    </header>
  )
}
