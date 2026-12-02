import { z } from 'zod'
import { adminSession } from '@/lib/local-auth'
import { findPhoto } from '@/lib/invitations'
import { servePhoto } from '@/lib/photo-server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await adminSession()) return new Response(null, { status: 404 })
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 })
  try {
    return await servePhoto(await findPhoto(id), request, false)
  } catch {
    return new Response(null, { status: 503 })
  }
}
export const HEAD = GET
