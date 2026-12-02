import { notFound } from 'next/navigation'
import { WeddingInvitation } from '@/components/wedding/invitation'
import { ANONYMOUS_DETAILS, DEFAULT_AMBIENT_AUDIO } from '@/lib/invitation-details'
import { DEFAULT_MUSIC, TEMPLATES, type Template } from '@/lib/music'

export function generateStaticParams() {
  return Object.keys(TEMPLATES).map((template) => ({ template }))
}
export const metadata = { title: 'Pratinjau Javanese Heritage', robots: { index: false, follow: false } }

export default async function TemplatePreview({ params }: { params: Promise<{ template: string }> }) {
  const { template } = await params
  if (!Object.hasOwn(TEMPLATES, template)) notFound()
  const javanese = template === 'javanese-heritage'
  return (
    <WeddingInvitation
      showcase={javanese}
      music={{
        ...DEFAULT_MUSIC,
        enabled: javanese,
        autoplay: true,
        loop: true,
        volume: 60,
        player_position: 'top-right',
        show_player: true,
      }}
      source={javanese ? { url: DEFAULT_AMBIENT_AUDIO, stored: true } : null}
      guest="Bapak / Ibu Tamu Undangan"
      invitation={{
        title: 'Undangan Pernikahan',
        groom: 'Nama Pria',
        bride: 'Nama Wanita',
        template: template as Template,
        slug: '',
        wedding_date: '2027-06-12',
        greeting: 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:',
        venue: 'Pendopo Ageng, Lokasi Acara Anda',
        status: 'draft',
        details: ANONYMOUS_DETAILS,
      }}
    />
  )
}
