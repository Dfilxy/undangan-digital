'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  Check, ChevronDown, Clock, Eye, ImagePlus, Music2, Smartphone, Type,
} from 'lucide-react'
import { DevicePreviewModal } from '@/components/wedding/device-preview-modal'
import {
  ANONYMOUS_DETAILS, DEFAULT_AMBIENT_AUDIO, DEFAULT_COUPLE_PHOTO,
} from '@/lib/invitation-details'
import { DEFAULT_MUSIC, type InvitationInput, type MusicSettings } from '@/lib/music'

const showcaseMusic: MusicSettings = {
  ...DEFAULT_MUSIC,
  enabled: true,
  autoplay: true,
  loop: true,
  volume: 60,
  fade_in: true,
  fade_out: true,
  player_position: 'top-right',
  show_player: true,
}

const navLinks = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'koleksi', label: 'Koleksi Tema' },
  { id: 'faq', label: 'FAQ' },
] as const

const faqItems = [
  {
    q: 'Bagaimana cara mencoba simulasi tema dengan nama saya sendiri?',
    a: 'Klik tombol "Preview & Simulasi Tema" pada kartu tema yang tersedia. Di panel samping, Anda bisa langsung mengetik nama mempelai, nama orang tua, nama tamu, tanggal acara, lokasi, serta mencoba 5 gaya font dan melihat hasilnya secara real-time di ukuran HP, Tablet, hingga Laptop.',
  },
  {
    q: 'Apakah tampilan undangan otomatis rapi di HP, Tablet, dan Laptop?',
    a: 'Ya. Setiap undangan dirancang responsif penuh: di layar HP tampil vertikal satu kolom yang nyaman dibaca, sementara di layar Laptop/Desktop otomatis beralih ke tata letak split-screen elegan.',
  },
  {
    q: 'Konten apa saja yang bisa disesuaikan setelah memesan undangan?',
    a: 'Seluruh teks sambutan, biodata mempelai dan orang tua, jadwal banyak acara lengkap dengan tautan Google Maps, linimasa kisah cinta, nomor rekening hadiah digital, foto sampul & galeri, hingga musik latar dapat disesuaikan sepenuhnya.',
  },
  {
    q: 'Apakah saya bisa memilih jenis huruf dan mengganti musik latar?',
    a: 'Bisa. Tersedia 5 pasangan font terkurasi yang bisa diuji langsung di simulasi, serta musik latar instrumen syahdu bawaan maupun pilihan audio kustom sesuai keinginan pasangan.',
  },
  {
    q: 'Bagaimana cara mengirim undangan dengan nama tamu yang berbeda-beda?',
    a: 'Setiap undangan memiliki satu tautan utama yang mendukung parameter nama tamu secara personal, sehingga nama Bapak/Ibu/Saudara/i otomatis tampil rapi di halaman sampul undangan.',
  },
  {
    q: 'Berapa lama masa aktif undangan digital yang sudah dibuat?',
    a: 'Cukup sekali bayar dan undangan Anda aktif selamanya tanpa biaya perpanjangan bulanan, lengkap dengan kemudahan pembaruan data apabila terjadi perubahan jadwal atau lokasi.',
  },
] as const

const availableTemplate = {
  id: 'javanese-heritage',
  name: 'Javanese Heritage',
  category: 'Tradisional Keraton',
  price: 'Rp 149.000',
  period: 'Sekali bayar · Aktif selamanya',
  description: 'Kanvas gading menyatu dengan ornamen gunungan, 5 pilihan font, animasi 3D, dan split-screen otomatis di laptop.',
  features: [
    'Split-screen otomatis di Laptop & Tablet',
    '5 pilihan gaya font offline',
    'Unggah foto sampul, mempelai & galeri',
    'Musik latar bawaan & pustaka audio',
  ],
} as const

const comingSoonTemplates = [
  { id: 'crimson-atelier', name: 'Crimson Atelier', category: 'Editorial Klasik' },
  { id: 'ivory-pavilion', name: 'Ivory Pavilion', category: 'Minimalis Kontemporer' },
] as const

const platformFeatures = [
  {
    icon: Smartphone,
    title: 'Presisi di HP, Tablet & Laptop',
    desc: 'Uji tampilan asli di setiap perangkat lewat simulasi langsung, termasuk split-screen khusus layar lebar.',
  },
  {
    icon: Type,
    title: '5 Pasangan Font Terkurasi',
    desc: 'Bebas mencoba 5 gaya tipografi—dari kaligrafi klasik hingga serif kerajaan—langsung di simulasi tema.',
  },
  {
    icon: ImagePlus,
    title: 'Kustomisasi Foto & Konten Penuh',
    desc: 'Nama pasangan, data keluarga, jadwal acara, perjalanan cinta, rekening hadiah, dan galeri foto dapat disesuaikan.',
  },
  {
    icon: Music2,
    title: 'Musik Latar Syahdu',
    desc: 'Dilengkapi iringan musik lembut yang otomatis berputar saat undangan dibuka dengan kontrol suara yang bersih.',
  },
]

export function LuxuryLanding() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [activeNav, setActiveNav] = useState<string>('beranda')
  const [headerSolid, setHeaderSolid] = useState(false)
  const [openFaq, setOpenFaq] = useState<number>(0)

  const showcaseInvitation: InvitationInput = {
    title: 'Undangan Pernikahan',
    groom: 'Nama Pria',
    bride: 'Nama Wanita',
    template: 'javanese-heritage',
    slug: '',
    wedding_date: '2027-06-12',
    greeting: 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:',
    venue: 'Pendopo Ageng, Lokasi Acara Anda',
    status: 'draft',
    details: ANONYMOUS_DETAILS,
  }

  useEffect(() => {
    const updateHeader = () => {
      const hero = document.getElementById('beranda')
      const threshold = hero ? Math.max(80, hero.offsetHeight - 76) : window.innerHeight - 76
      setHeaderSolid(window.scrollY >= threshold)
    }
    updateHeader()
    window.addEventListener('scroll', updateHeader, { passive: true })
    window.addEventListener('resize', updateHeader)
    return () => {
      window.removeEventListener('scroll', updateHeader)
      window.removeEventListener('resize', updateHeader)
    }
  }, [])

  useEffect(() => {
    const sections = navLinks
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)
    if (!sections.length || typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveNav(entry.target.id)
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 },
    )
    sections.forEach((sec) => observer.observe(sec))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const scope = rootRef.current
    if (!scope) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      const curtain = scope.querySelector<HTMLElement>('.rw-curtain')
      if (curtain) curtain.style.display = 'none'
      return
    }

    gsap.registerPlugin(ScrollTrigger)
    const ctx = gsap.context(() => {
      // 1. Signature Red Curtain Reveal during hero entrance
      const tl = gsap.timeline({ defaults: { ease: 'power4.inOut' } })
      tl.to('.rw-curtain-mark', { opacity: 0, y: -14, duration: 0.35, delay: 0.16 })
        .to('.rw-curtain', { yPercent: -100, duration: 0.85, display: 'none' }, '-=0.12')
        .from('.rw-hero-stagger', {
          y: 26,
          opacity: 0,
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
        }, '-=0.45')
        .fromTo(
          '.rw-hero-gold-line',
          { scaleX: 0 },
          { scaleX: 1, duration: 0.75, ease: 'power3.out' },
          '-=0.45',
        )

      // Subtle parallax on full-screen hero background
      const heroBg = scope.querySelector<HTMLElement>('.rw-hero-bg img')
      if (heroBg) {
        gsap.fromTo(
          heroBg,
          { scale: 1.04, yPercent: 0 },
          {
            scale: 1.1,
            yPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: '.rw-hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          },
        )
      }

      // 2. Thin animated gold lines underneath headings
      gsap.utils.toArray<HTMLElement>('.rw-gold-line').forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: line,
              start: 'top 86%',
              toggleActions: 'play none none reverse',
            },
          },
        )
      })

      // 3. Cinematic photography reveal + subtle parallax
      gsap.utils.toArray<HTMLElement>('.rw-photo-reveal').forEach((box) => {
        const img = box.querySelector('img')
        gsap.fromTo(
          box,
          { clipPath: 'inset(10% 0% 10% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.05,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: box,
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          },
        )
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.14, yPercent: -4 },
            {
              scale: 1.02,
              yPercent: 4,
              ease: 'none',
              scrollTrigger: {
                trigger: box,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
              },
            },
          )
        }
      })

      // 4. Staggered template card entrance
      gsap.from('.rw-template-card', {
        y: 36,
        opacity: 0,
        duration: 0.75,
        stagger: 0.14,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.rw-template-grid',
          start: 'top 82%',
          toggleActions: 'play none none reverse',
        },
      })

      // 5. Staggered feature cards
      gsap.from('.rw-feature-card', {
        y: 28,
        opacity: 0,
        duration: 0.68,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.rw-feature-grid',
          start: 'top 84%',
          toggleActions: 'play none none reverse',
        },
      })

      // 6. Staggered FAQ items
      gsap.from('.rw-faq-item', {
        y: 22,
        opacity: 0,
        duration: 0.62,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.rw-faq-list',
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
      })
    }, scope)

    return () => ctx.revert()
  }, [])

  return (
    <div ref={rootRef} className="rw-portal">
      {/* Signature Red Curtain Entrance */}
      <div className="rw-curtain" aria-hidden="true">
        <div className="rw-curtain-mark">
          <span className="rw-curtain-line" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/portal/temuarsa-logo-light.png" alt="Temuarsa" className="rw-curtain-logo" />
          <span className="rw-curtain-line" />
        </div>
      </div>

      {/* Transparent-over-Hero Fixed Header -> Solid Primary Red (#B91C2C) After Hero */}
      <header className={'rw-header' + (headerSolid ? ' scrolled' : '')}>
        <Link href="/" className="rw-brand" aria-label="Temuarsa Beranda">
          <span className="rw-brand-logo-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal/temuarsa-logo.png" alt="Temuarsa" className="rw-brand-logo color" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal/temuarsa-logo-light.png" alt="" aria-hidden="true" className="rw-brand-logo light" />
          </span>
        </Link>

        <nav className="rw-nav" aria-label="Navigasi utama">
          {navLinks.map((item) => (
            <a
              key={item.id}
              href={'#' + item.id}
              className={'rw-nav-link' + (activeNav === item.id ? ' active' : '')}
              onClick={() => setActiveNav(item.id)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        {/* Full-Viewport Editorial Hero (Exact 1-Screen Height with Swappable Background) */}
        <section className="rw-hero" id="beranda">
          <div className="rw-hero-bg" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal/hero-bg.jpg?v=2" alt="" />
          </div>
          <div className="rw-hero-veil" aria-hidden="true" />

          <div className="rw-hero-copy">
            <span className="rw-eyebrow rw-hero-stagger">Katalog Undangan Pernikahan Digital</span>
            <h1 className="rw-hero-stagger">
              Undangan Digital Elegan, <span>Dirancang Penuh Makna.</span>
            </h1>
            <span className="rw-hero-gold-line center" aria-hidden="true" />
            <p className="rw-lead rw-hero-stagger">
              Jelajahi koleksi tema undangan pernikahan eksklusif dan coba simulasi langsung dengan
              nama pasangan, tanggal acara, serta pilihan tipografi Anda di layar HP, Tablet, hingga Laptop.
            </p>
          </div>

          <a href="#koleksi" className="rw-scroll-cue rw-hero-stagger" onClick={() => setActiveNav('koleksi')}>
            <span>Lihat Koleksi Tema</span>
            <ChevronDown size={15} aria-hidden="true" />
          </a>
        </section>

        {/* Solid Primary Red Brand Metrics Band */}
        <section className="rw-red-band">
          <div className="rw-red-band-inner">
            <div className="rw-metric">
              <strong>5 Font</strong>
              <span>Pilihan tipografi terkurasi</span>
            </div>
            <div className="rw-metric">
              <strong>3 Perangkat</strong>
              <span>Simulasi HP, Tablet &amp; Laptop</span>
            </div>
            <div className="rw-metric">
              <strong>Musik Latar</strong>
              <span>Audio lembut &amp; dapat dikustom</span>
            </div>
            <div className="rw-metric">
              <strong>1 Tautan</strong>
              <span>Sapaan personal setiap tamu</span>
            </div>
          </div>
        </section>

        {/* Template Collection: Interactive Preview Simulation + Blurred Coming Soon Cards */}
        <section className="rw-section" id="koleksi">
          <div className="rw-section-head">
            <span className="rw-eyebrow">Koleksi &amp; Harga Tema</span>
            <h2>Jelajahi &amp; Coba Simulasi Tema</h2>
            <span className="rw-gold-line center" aria-hidden="true" />
            <p>Klik tombol pratinjau untuk mencoba memasukkan nama Anda sendiri, memilih gaya font, dan melihat tampilan di berbagai perangkat.</p>
          </div>

          <div className="rw-template-grid">
            {/* Active Template Card (Preview & Simulasi only — no Gunakan Tema button) */}
            <article className="rw-template-card available">
              <div className="rw-template-media">
                <div className="rw-photo-reveal">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={DEFAULT_COUPLE_PHOTO} alt={availableTemplate.name} />
                </div>
                <span className="rw-status-tag live">Tersedia</span>
              </div>

              <div className="rw-template-body">
                <span className="rw-template-cat">{availableTemplate.category}</span>
                <h3>{availableTemplate.name}</h3>
                <p className="rw-template-desc">{availableTemplate.description}</p>

                <div className="rw-price-box">
                  <strong>{availableTemplate.price}</strong>
                  <small>{availableTemplate.period}</small>
                </div>

                <ul className="rw-check-list">
                  {availableTemplate.features.map((feat) => (
                    <li key={feat}>
                      <Check size={14} aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="rw-template-actions">
                  <button
                    type="button"
                    className="rw-btn-red full"
                    onClick={() => setPreviewOpen(true)}
                  >
                    <Eye size={16} aria-hidden="true" />
                    <span>Preview &amp; Simulasi Tema</span>
                  </button>
                </div>
              </div>
            </article>

            {/* Blurred Coming Soon Cards (Clean — no placeholder descriptions/features) */}
            {comingSoonTemplates.map((tpl) => (
              <article key={tpl.id} className="rw-template-card coming-soon-blur">
                <div className="rw-blur-backdrop" aria-hidden="true">
                  <div className="rw-blur-media" />
                  <div className="rw-blur-lines">
                    <span className="w-40" />
                    <span className="w-70" />
                    <span className="w-90" />
                    <span className="w-60" />
                    <span className="w-80" />
                  </div>
                </div>
                <div className="rw-blur-overlay">
                  <span className="rw-status-tag soon inline">
                    <Clock size={12} aria-hidden="true" />
                    <span>Coming Soon</span>
                  </span>
                  <span className="rw-template-cat">{tpl.category}</span>
                  <h3>{tpl.name}</h3>
                  <span className="rw-coming-divider" aria-hidden="true" />
                  <small>Tema baru sedang dalam tahap perancangan</small>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Features Section on Soft Rose White (#FFF5F5) */}
        <section className="rw-section rose" id="fitur">
          <div className="rw-section-inner">
            <div className="rw-section-head">
              <span className="rw-eyebrow">Keunggulan Tema</span>
              <h2>Dirancang Rapi untuk Momen Istimewa Anda</h2>
              <span className="rw-gold-line center" aria-hidden="true" />
              <p>Setiap detail tampilan, tipografi, animasi, dan pengalaman tamu dirancang dengan presisi tinggi.</p>
            </div>

            <div className="rw-feature-grid">
              {platformFeatures.map((item) => {
                const Icon = item.icon
                return (
                  <article className="rw-feature-card" key={item.title}>
                    <span className="rw-feature-icon" aria-hidden="true"><Icon size={20} /></span>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        {/* Solid Primary Red FAQ Section with Gold Accents & Crisp White Accordion Cards */}
        <section className="rw-faq-band" id="faq">
          <div className="rw-faq-inner">
            <div className="rw-faq-head">
              <span className="rw-faq-kicker">Pertanyaan Umum</span>
              <h2>Frequently Asked Questions</h2>
              <span className="rw-gold-line center" aria-hidden="true" />
              <p>
                Hal-hal yang paling sering ditanyakan seputar simulasi tema, penyesuaian konten, dan tampilan undangan digital kami.
              </p>
            </div>

            <div className="rw-faq-list">
              {faqItems.map((item, idx) => {
                const isOpen = openFaq === idx
                return (
                  <article className={'rw-faq-item' + (isOpen ? ' open' : '')} key={item.q}>
                    <button
                      type="button"
                      className="rw-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span className="rw-faq-num">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="rw-faq-q">{item.q}</span>
                      <span className="rw-faq-icon" aria-hidden="true">
                        <ChevronDown size={18} />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="rw-faq-answer">
                        <p>{item.a}</p>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="rw-footer">
        <div className="rw-footer-inner">
          <Link href="/" className="rw-brand" aria-label="Temuarsa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal/temuarsa-logo.png" alt="Temuarsa" className="rw-brand-logo small" />
          </Link>
          <small>© 2026 Temuarsa · Koleksi Undangan Pernikahan Digital</small>
        </div>
      </footer>

      <DevicePreviewModal
        key={'landing:' + String(previewOpen)}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        initialDevice="mobile"
        allowSimulation
        showcase
        invitation={showcaseInvitation}
        music={showcaseMusic}
        source={{ url: DEFAULT_AMBIENT_AUDIO, stored: true }}
        guest="Bapak / Ibu Tamu Undangan"
      />
    </div>
  )
}
