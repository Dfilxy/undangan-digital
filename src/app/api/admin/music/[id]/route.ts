import { z } from 'zod'
import { adminSession } from '@/lib/local-auth'
import { findTrack } from '@/lib/invitations'
import { serveAudio } from '@/lib/music-server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await adminSession()) return new Response(null, { status: 404 })
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 })
  try { return await serveAudio(await findTrack(id), request) }
  catch { return new Response(null, { status: 503 }) }
}
export const HEAD = GET
