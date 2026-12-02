import 'server-only'
import { createPool, type ResultSetHeader } from 'mysql2/promise'

import { mysqlConfig } from './local-data'

export const databaseConfigured = Boolean(mysqlConfig())
const globalDatabase = globalThis as typeof globalThis & { vowPool?: ReturnType<typeof createPool> }

export function database() {
  if (globalDatabase.vowPool) return globalDatabase.vowPool
  const config = mysqlConfig()
  if (!config) throw new Error('MySQL belum dikonfigurasi.')
  return globalDatabase.vowPool ??= createPool({
    ...config, dateStrings: true, decimalNumbers: true, timezone: 'Z',
    connectionLimit: 8,
  })
}
type SqlValue = string | number | boolean | null
export async function rows<T>(sql: string, args: SqlValue[] = []): Promise<T[]> {
  const [result] = await database().execute(sql, args)
  return result as T[]
}
export async function first<T>(sql: string, args: SqlValue[] = []): Promise<T | undefined> {
  return (await rows<T>(sql, args))[0]
}
export async function execute(sql: string, args: SqlValue[] = []) {
  const [result] = await database().execute<ResultSetHeader>(sql, args)
  return result
}
export function errorCode(error: unknown) {
  return error instanceof Error && 'code' in error ? error.code : null
}
