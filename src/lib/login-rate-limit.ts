type AttemptRecord = {
  count: number
  resetAt: number
}

const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_ACCOUNT = 5
const MAX_ATTEMPTS_PER_IP = 15

const accountAttempts = new Map<string, AttemptRecord>()
const ipAttempts = new Map<string, AttemptRecord>()

function normalizeIp(raw: string | null | undefined): string {
  const first = (raw ?? '').split(',')[0]?.trim().toLowerCase() ?? ''
  return first.slice(0, 80) || 'local'
}

function accountKey(ip: string, email: string): string {
  return `${normalizeIp(ip)}:${email.trim().toLowerCase().slice(0, 254)}`
}

function pruneAndRead(store: Map<string, AttemptRecord>, key: string, now: number): AttemptRecord | null {
  const record = store.get(key)
  if (!record) return null
  if (now >= record.resetAt) {
    store.delete(key)
    return null
  }
  return record
}

function increment(store: Map<string, AttemptRecord>, key: string, now: number) {
  const existing = pruneAndRead(store, key, now)
  if (existing) {
    existing.count += 1
    return
  }
  if (store.size > 5000) {
    for (const [k, v] of store.entries()) {
      if (now >= v.resetAt) store.delete(k)
    }
  }
  store.set(key, { count: 1, resetAt: now + WINDOW_MS })
}

export function checkLoginRateLimit(
  ip: string | null | undefined,
  email: string,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  const ipKey = normalizeIp(ip)
  const accKey = accountKey(ipKey, email)
  const ipRec = pruneAndRead(ipAttempts, ipKey, now)
  const accRec = pruneAndRead(accountAttempts, accKey, now)

  const ipBlocked = ipRec && ipRec.count >= MAX_ATTEMPTS_PER_IP
  const accBlocked = accRec && accRec.count >= MAX_ATTEMPTS_PER_ACCOUNT

  if (ipBlocked || accBlocked) {
    const resetAt = Math.max(ipBlocked ? ipRec.resetAt : 0, accBlocked ? accRec.resetAt : 0)
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    }
  }
  return { allowed: true, retryAfterSeconds: 0 }
}

export function recordFailedLogin(ip: string | null | undefined, email: string, now = Date.now()) {
  const ipKey = normalizeIp(ip)
  increment(ipAttempts, ipKey, now)
  increment(accountAttempts, accountKey(ipKey, email), now)
}

export function clearLoginAttempts(ip: string | null | undefined, email: string) {
  accountAttempts.delete(accountKey(normalizeIp(ip), email))
}

export function resetLoginRateLimiter() {
  accountAttempts.clear()
  ipAttempts.clear()
}
