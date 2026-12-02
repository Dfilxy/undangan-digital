import { saveTrack } from '@/app/admin/actions'
import { adminSession } from '@/lib/local-auth'
import { MAX_AUDIO_BYTES } from '@/lib/music'

export async function POST(request: Request) {
  if (!await adminSession()) return Response.json({ error: 'Sesi berakhir. Silakan masuk kembali.' }, { status: 401 })
  const host = request.headers.get('host')
  const origin = request.headers.get('origin')
  if (!host || !origin || !['http://' + host, 'https://' + host].includes(origin)) {
    return new Response(null, { status: 403 })
  }
  const length = Number(request.headers.get('content-length'))
  if (!Number.isSafeInteger(length) || length <= 0) return new Response(null, { status: 411 })
  if (length > MAX_AUDIO_BYTES + 64 * 1024) return Response.json({ error: 'Batas unggahan 15 MB.' }, { status: 413 })
  try {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return Response.json({ error: 'Pilih berkas audio.' }, { status: 400 })
    const result = await saveTrack({ id: form.get('id') ?? undefined, title: form.get('title'),
      artist: form.get('artist'), authorized: form.has('authorized'), source: { kind: 'file' } }, file)
    return Response.json(result, { status: result.track ? 200 : 400 })
  } catch {
    return Response.json({ error: 'Unggahan gagal diproses.' }, { status: 400 })
  }
}
