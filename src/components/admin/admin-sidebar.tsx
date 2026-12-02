'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChevronRight, FolderHeart, LayoutDashboard, Music2, ScrollText,
} from 'lucide-react'

const navItems = [
  { href: '/admin/dashboard', label: 'Ringkasan', icon: LayoutDashboard, exact: true },
  { href: '/admin/undangan', label: 'Undangan', icon: ScrollText, exact: false },
  { href: '/admin/media', label: 'Pustaka Media', icon: FolderHeart, exact: false },
  { href: '/admin/musik', label: 'Pustaka Musik', icon: Music2, exact: false },
]

export function AdminSidebar({
  email,
  onNavigate,
}: {
  email: string
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const initial = (email.trim()[0] || 'A').toUpperCase()

  return (
    <aside className="studio-sidebar">
      <div className="studio-sidebar-top">
        <div className="studio-brand-zone">
          <Link className="studio-brand" href="/admin/dashboard" aria-label="Temuarsa Admin Portal" onClick={onNavigate}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal/temuarsa-logo-light.png" alt="Temuarsa" className="studio-brand-logo" />
          </Link>
        </div>

        <div className="studio-nav-sections">
          <div className="studio-nav-group">
            <span className="studio-nav-heading">Menu Utama</span>
            <nav aria-label="Menu utama admin" className="studio-nav">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(item.href + '/')
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={'studio-nav-link' + (active ? ' active' : '')}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span className="studio-nav-icon" aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <span className="studio-nav-label">{item.label}</span>
                    {active && <ChevronRight size={14} className="studio-nav-arrow" aria-hidden="true" />}
                  </Link>
                )
              })}
            </nav>
          </div>
        </div>
      </div>

      <div className="studio-sidebar-foot">
        <div className="studio-user-card">
          <div className="studio-user-row">
            <span className="studio-user-avatar" aria-hidden="true">{initial}</span>
            <div className="studio-user-meta">
              <span className="studio-user-role">Superadmin</span>
              <small title={email}>{email}</small>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
