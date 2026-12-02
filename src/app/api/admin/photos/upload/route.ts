import { adminSession } from '@/lib/local-auth'
import { MAX_PHOTO_BYTES } from '@/lib/invitation-details'
import { storePhoto } from '@/lib/photo-server'

export async function POST(request: Request) {
  if (!await adminSession()) {
    return Response.json({ error: 'Sesi berakhir. Silakan masuk kembali.' }, { status: 401 })
  }
  const host = request.headers.get('host')
  const origin = request.headers.get('origin')
  if (!host || !origin || !['http://' + host, 'https://' + host].includes(origin)) {
    return new Response(null, { status: 403 })
  }
  const length = Number(request.headers.get('content-length'))
  if (!Number.isSafeInteger(length) || length <= 0) return new Response(null, { status: 411 })
  if (length > MAX_PHOTO_BYTES + 64 * 1024) {
    return Response.json({ error: 'Batas unggahan foto 8 MB.' }, { status: 413 })
  }
  try {
    const form = await request.formData()
    const file = form.get('file')
    const alt = String(form.get('alt') ?? '')
    if (!(file instanceof File)) {
      return Response.json({ error: 'Pilih berkas foto terlebih dahulu.' }, { status: 400 })
    }
    const photo = await storePhoto(file, alt)
    return Response.json({ photo }, { status: 200 })
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Foto gagal diunggah.' },
      { status: 400 },
    )
  }
}
