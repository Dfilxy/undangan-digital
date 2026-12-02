import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { adminSession, signIn } from '@/lib/local-auth'
import { checkLoginRateLimit, clearLoginAttempts, recordFailedLogin } from '@/lib/login-rate-limit'
import { databaseConfigured } from '@/lib/mysql'

export const metadata = { title: 'Login Admin', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

async function login(fields: FormData) {
  'use server'
  const email = String(fields.get('email') ?? '').trim()
  const password = String(fields.get('password') ?? '')
  const reqHeaders = await headers()
  const clientIp = reqHeaders.get('x-forwarded-for') ?? reqHeaders.get('x-real-ip') ?? 'local'

  const limit = checkLoginRateLimit(clientIp, email)
  if (!limit.allowed) redirect('/admin/login?terbatas=1')

  if (!email || !password) {
    recordFailedLogin(clientIp, email)
    redirect('/admin/login?gagal=1')
  }

  const ok = await signIn(email, password).catch(() => false)
  if (!ok) {
    recordFailedLogin(clientIp, email)
    redirect('/admin/login?gagal=1')
  }

  clearLoginAttempts(clientIp, email)
  redirect('/admin/dashboard')
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ gagal?: string; terbatas?: string }>
}) {
  const configured = databaseConfigured
  if (configured && await adminSession()) redirect('/admin/dashboard')
  const { gagal, terbatas } = await searchParams

  return (
    <main className="login">
      <form action={login} className="panel stack">
        <Link href="/" className="login-brand" aria-label="Temuarsa">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/portal/temuarsa-logo.png" alt="Temuarsa" className="login-logo" />
        </Link>
        <h1>Masuk ke portal admin</h1>
        {!configured && <p className="notice">Koneksi MySQL belum dikonfigurasi.</p>}
        {terbatas && (
          <p className="error" role="alert">
            Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.
          </p>
        )}
        {gagal && !terbatas && (
          <p className="error" role="alert">
            Email atau kata sandi tidak valid untuk akun superadmin.
          </p>
        )}
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Kata sandi
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button disabled={!configured}>Masuk</button>
      </form>
    </main>
  )
}
