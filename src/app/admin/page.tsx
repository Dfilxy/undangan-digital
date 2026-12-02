import { redirect } from 'next/navigation'
import { adminSession } from '@/lib/local-auth'

export const dynamic = 'force-dynamic'

export default async function AdminRootRedirect() {
  const user = await adminSession()
  redirect(user ? '/admin/dashboard' : '/admin/login')
}
