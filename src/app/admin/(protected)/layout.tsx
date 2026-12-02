import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin/admin-shell'
import { requireAdmin, signOut } from '@/lib/local-auth'

export const metadata = { robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

async function logout() {
  'use server'
  await signOut()
  redirect('/admin/login')
}

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin()
  return (
    <AdminShell email={user.email} logoutAction={logout}>
      {children}
    </AdminShell>
  )
}
