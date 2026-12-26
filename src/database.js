import fs from 'node:fs'
import path from 'node:path'

const EMPTY = () => ({ users: {}, groups: {}, afk: {} })

let dbPath = path.resolve('database/db.json')
let data = EMPTY()
let saveTimer = null

function writeNow() {
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
    const tmp = `${dbPath}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2))
    fs.renameSync(tmp, dbPath)
  } catch (err) {
    console.error('[db] Gagal menyimpan database:', err.message)
  }
}

export function initDatabase(file) {
  if (file) dbPath = path.resolve(file)
  data = EMPTY()
  try {
    if (fs.existsSync(dbPath)) {
      const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8'))
      data = {
        users: parsed.users || {},
        groups: parsed.groups || {},
        afk: parsed.afk || {},
      }
    } else {
      writeNow()
    }
  } catch (err) {
    console.error('[db] Database rusak, mulai dari kosong:', err.message)
    data = EMPTY()
  }
  return data
}

export function getData() {
  return data
}

// Simpan dengan jeda singkat supaya banyak perubahan beruntun cukup ditulis sekali.
export function saveDatabase() {
  if (saveTimer) return
  saveTimer = setTimeout(() => {
    saveTimer = null
    writeNow()
  }, 300)
  saveTimer.unref?.()
}

export function flushDatabase() {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  writeNow()
}

export const expNeeded = (level) => 500 * Math.max(1, Number(level) || 1)

function createUser(jid) {
  return {
    jid,
    name: '',
    registered: false,
    koin: 0,
    exp: 0,
    level: 1,
    stamina: 100,
    lastStamina: Date.now(),
    lastDaily: 0,
    inventory: {},
    createdAt: Date.now(),
  }
}

export function getUser(jid) {
  const key = String(jid || '')
  if (!data.users[key]) data.users[key] = createUser(key)
  const user = data.users[key]
  user.inventory ||= {}
  user.koin = user.koin || 0
  user.exp = user.exp || 0
  user.level = user.level || 1
  if (typeof user.stamina !== 'number') user.stamina = 100
  return user
}

export function refreshStamina(user) {
  const now = Date.now()
  const last = user.lastStamina || now
  const regen = Math.floor((now - last) / 15000)
  if (regen > 0) {
    user.stamina = Math.min(100, (user.stamina ?? 100) + regen)
    user.lastStamina = now
  }
  return user.stamina
}

export function useStamina(user, amount) {
  refreshStamina(user)
  if (user.stamina < amount) return false
  user.stamina -= amount
  user.lastStamina = Date.now()
  saveDatabase()
  return true
}

export function addExp(user, amount) {
  user.exp = (user.exp || 0) + Math.max(0, Number(amount) || 0)
  let leveledUp = false
  while (user.exp >= expNeeded(user.level)) {
    user.exp -= expNeeded(user.level)
    user.level += 1
    leveledUp = true
  }
  return { leveledUp, level: user.level }
}

export function levelProgress(user) {
  const level = user.level || 1
  const need = expNeeded(level)
  return {
    level,
    exp: user.exp || 0,
    need,
    percent: Math.min(100, Math.floor(((user.exp || 0) / need) * 100)),
  }
}

export function createGroup() {
  return {
    welcome: false,
    welcomeText: 'Halo @user, selamat datang di @group! 👋',
    goodbye: false,
    goodbyeText: 'Selamat tinggal @user, semoga sukses selalu! 👋',
    antilink: false,
  }
}

export function getUserRank(jid) {
  const sorted = Object.entries(data.users).sort((a, b) => (b[1].koin || 0) - (a[1].koin || 0))
  const index = sorted.findIndex(([key]) => key === jid)
  return index === -1 ? null : { rank: index + 1, total: sorted.length }
}

export function getGroup(jid) {
  const key = String(jid || '')
  if (!data.groups[key]) data.groups[key] = createGroup()
  const group = data.groups[key]
  const defaults = createGroup()
  for (const [k, v] of Object.entries(defaults)) {
    if (group[k] === undefined) group[k] = v
  }
  return group
}
