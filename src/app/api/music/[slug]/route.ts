import { publishedTrack } from '@/lib/invitations'
import { databaseConfigured } from '@/lib/mysql'
import { serveAudio } from '@/lib/music-server'
import { slugSchema } from '@/lib/validation'

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!databaseConfigured || !slugSchema.safeParse(slug).success) return new Response(null, { status: 404 })
  try { return await serveAudio(await publishedTrack(slug), request) }
  catch { return new Response(null, { status: 503 }) }
}
export const HEAD = GET
