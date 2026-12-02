import { z } from 'zod'
import { publishedPhoto } from '@/lib/invitations'
import { databaseConfigured } from '@/lib/mysql'
import { servePhoto } from '@/lib/photo-server'
import { slugSchema } from '@/lib/validation'

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params
  if (!databaseConfigured || !slugSchema.safeParse(slug).success || !z.uuid().safeParse(id).success) {
    return new Response(null, { status: 404 })
  }
  try {
    return await servePhoto(await publishedPhoto(slug, id), request, true)
  } catch {
    return new Response(null, { status: 503 })
  }
}
export const HEAD = GET
