import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { platform } from 'node:os'

export const localData = resolve(process.env.VOW_DATA_ROOT || (platform() === 'win32' ? 'C:/laragon/data/vow-studio' : '.local'))
export const musicDirectory = resolve(process.env.MUSIC_DIRECTORY || resolve(localData, 'wedding-music'))
export const photoDirectory = resolve(process.env.PHOTO_DIRECTORY || resolve(localData, 'wedding-photos'))
export function mysqlConfig() {
  if (process.env.MYSQL_USER && process.env.MYSQL_DATABASE) {
    return { host: process.env.MYSQL_HOST || '127.0.0.1', port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE }
  }
  try {
    return JSON.parse(readFileSync(resolve(localData, 'mysql.json'), 'utf8')) as {
      host: string; port: number; user: string; password: string; database: string
    }
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null
    throw error
  }
}
