import { randomBytes, randomUUID, scryptSync } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { localData } from '../src/lib/local-data.ts'
import { createConnection } from 'mysql2/promise'

const host = '127.0.0.1'
const port = 3306
const name = 'vow_studio'
const user = 'vow_studio_app'
const adminEmail = 'admin@vowstudio.test'
const root = await createConnection({
  host, port, user: process.env.VOW_MYSQL_SETUP_USER || 'root',
  password: process.env.VOW_MYSQL_SETUP_PASSWORD || '', multipleStatements: true,
})
try {
  await root.query('CREATE DATABASE IF NOT EXISTS vow_studio CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci')
  await root.query('USE vow_studio')
  await root.query(await readFile(new URL('../mysql/schema.sql', import.meta.url), 'utf8'))
  const [detailsColumn] = await root.execute(
    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME='invitations' AND COLUMN_NAME='details'",
    [name],
  )
  if (!detailsColumn.length) {
    await root.query('ALTER TABLE invitations ADD COLUMN details JSON NULL AFTER status')
  }
  const [users] = await root.execute("SELECT User FROM mysql.user WHERE User=? AND Host='127.0.0.1'", [user])
  await mkdir(localData, { recursive: true })
  const configPath = resolve(localData, 'mysql.json')
  let envExists = false
  try { await readFile(configPath); envExists = true } catch (e) { if (e.code !== 'ENOENT') throw e }
  if (!envExists) {
    if (users.length) throw new Error('Pengguna MySQL aplikasi sudah ada. Pulihkan mysql.json sebelum melanjutkan.')
    const appPassword = randomBytes(24).toString('hex')
    await root.query("CREATE USER 'vow_studio_app'@'127.0.0.1' IDENTIFIED BY ?", [appPassword])
    await root.query("GRANT SELECT, INSERT, UPDATE, DELETE ON vow_studio.* TO 'vow_studio_app'@'127.0.0.1'")
    await writeFile(configPath, JSON.stringify({ host, port, user, password: appPassword, database: name }), { flag: 'wx', mode: 0o600 })
  }
  const [admins] = await root.execute('SELECT id FROM admins WHERE email=?', [adminEmail])
  if (!admins.length) {
    const password = randomBytes(18).toString('base64url')
    const salt = randomBytes(16).toString('hex')
    await writeFile(resolve(localData, 'admin-login.txt'), 'Email: ' + adminEmail + '\nKata sandi: ' + password + '\n', { flag: 'wx', mode: 0o600 })
    await root.execute('INSERT INTO admins VALUES (?, ?, ?, ?)', [randomUUID(), adminEmail, salt, scryptSync(password, salt, 64).toString('hex')])
    console.log('Akun superadmin dibuat. Buka admin-login.txt di folder data privat untuk kredensial.')
  } else {
    console.log('Akun superadmin sudah tersedia.')
  }
  console.log('Database vow_studio siap.')
} finally { await root.end() }
