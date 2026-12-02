import 'server-only'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { databaseConfigured, execute, first } from './mysql'

const cookieName = 'vow_admin'
const sessionHours = 12
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
const derivePassword = promisify(scrypt)

export const adminSession = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value
  if (!databaseConfigured || !token || !/^[a-f0-9]{64}$/.test(token)) return null
  const admin = await first<{ id: string; email: string }>(
    'SELECT a.id, a.email FROM admins a JOIN admin_sessions s ON s.admin_id=a.id WHERE s.token_hash=? AND s.expires_at > UTC_TIMESTAMP()',
    [hashToken(token)],
  )
  return admin ?? null
})
export async function requireAdmin() {
  const admin = await adminSession()
  if (!admin) redirect('/admin/login')
  return admin
}
export async function signIn(email: string, password: string) {
  if (!databaseConfigured || !email || email.length > 254 || !password || password.length > 256) return false
  const admin = await first<{ id: string; salt: string; password_hash: string }>(
    'SELECT id,salt,password_hash FROM admins WHERE email=?', [email.toLowerCase()])
  const derived = await derivePassword(password, admin?.salt ?? '00000000000000000000000000000000', 64) as Buffer
  if (!admin || !timingSafeEqual(derived, Buffer.from(admin.password_hash, 'hex'))) return false
  const jar = await cookies()
  const previous = jar.get(cookieName)?.value
  if (previous) await execute('DELETE FROM admin_sessions WHERE token_hash=?', [hashToken(previous)])
  await execute('DELETE FROM admin_sessions WHERE expires_at <= UTC_TIMESTAMP()')
  const token = randomBytes(32).toString('hex')
  await execute('INSERT INTO admin_sessions VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 12 HOUR))', [hashToken(token), admin.id])
  const protocol = (await headers()).get('x-forwarded-proto')
  jar.set(cookieName, token, { httpOnly: true, sameSite: 'strict', secure: protocol === 'https', path: '/', maxAge: sessionHours * 3600 })
  return true
}
export async function signOut() {
  const jar = await cookies()
  const token = jar.get(cookieName)?.value
  if (token) await execute('DELETE FROM admin_sessions WHERE token_hash=?', [hashToken(token)])
  jar.delete(cookieName)
}
