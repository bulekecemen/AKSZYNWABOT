// Kumpulan fungsi bantu yang dipakai bersama oleh handler dan plugin.

export function bare(jid) {
  if (!jid) return ''
  return String(jid).split('@')[0].split(':')[0]
}

export function normalizeJid(jid) {
  if (!jid) return ''
  const [user, server] = String(jid).split('@')
  const cleanUser = user.split(':')[0]
  return server ? `${cleanUser}@${server}` : cleanUser
}

export function isGroupJid(jid) {
  return typeof jid === 'string' && jid.endsWith('@g.us')
}

export function participantJids(p) {
  if (!p) return []
  return [p.id, p.phoneNumber, p.lid, p.jid].filter(Boolean)
}

// JID yang cocok dipakai untuk mention: utamakan nomor telepon.
export function participantJid(p) {
  if (!p) return ''
  return p.phoneNumber || p.jid || p.id || p.lid || ''
}

// Cari participant dari sebuah JID / daftar JID. Cocokkan lewat angka polos
// supaya LID dan nomor telepon tetap ketemu.
export function findParticipant(participants = [], jidLike) {
  const wants = (Array.isArray(jidLike) ? jidLike : [jidLike])
    .filter(Boolean)
    .map(bare)
    .filter(Boolean)
  if (!wants.length) return null
  for (const p of participants || []) {
    const ids = participantJids(p).map(bare)
    if (ids.some((id) => wants.includes(id))) return p
  }
  return null
}

export function isAdminParticipant(p) {
  return Boolean(p && p.admin)
}

export function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function formatRupiah(number) {
  const n = Number(number) || 0
  return `Rp ${n.toLocaleString('id-ID')}`
}

export function formatBytes(bytes) {
  const value = Number(bytes) || 0
  if (value <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
  return `${(value / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000))
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const parts = []
  if (days) parts.push(`${days} hari`)
  if (hours) parts.push(`${hours} jam`)
  if (minutes) parts.push(`${minutes} menit`)
  if (!days && !hours && !minutes) parts.push(`${seconds} detik`)
  return parts.join(' ')
}

export function formatShortDuration(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000))
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const parts = []
  if (days) parts.push(`${days}d`)
  if (hours) parts.push(`${hours}j`)
  if (minutes) parts.push(`${minutes}m`)
  if (!days && !hours) parts.push(`${seconds}d`)
  return parts.join(' ')
}

export function progressBar(percent, size = 10) {
  const safe = Math.max(0, Math.min(100, Number(percent) || 0))
  const filled = Math.round((safe / 100) * size)
  return `${'▰'.repeat(filled)}${'▱'.repeat(size - filled)}`
}

// Parse " --30menit istirahat" menjadi { ms: 1800000, rest: 'istirahat' }.
export function parseDurationFlag(text) {
  const raw = String(text || '').trim()
  const match = raw.match(/^(?:--|-)(\d+)\s*(detik|dtk|menit|mnt|jam|hari|minggu|mgg)\b\s*/i)
  if (!match) return { ms: null, rest: raw }
  const amount = parseInt(match[1], 10)
  const unit = match[2].toLowerCase()
  const multipliers = {
    detik: 1000,
    dtk: 1000,
    menit: 60 * 1000,
    mnt: 60 * 1000,
    jam: 60 * 60 * 1000,
    hari: 24 * 60 * 60 * 1000,
    minggu: 7 * 24 * 60 * 60 * 1000,
    mgg: 7 * 24 * 60 * 60 * 1000,
  }
  return { ms: amount * multipliers[unit], rest: raw.slice(match[0].length).trim() }
}

export function getTimeGreeting(date = new Date(), timeZone = 'Asia/Jakarta') {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone })
      .format(date)
      .replace(/\D/g, ''),
  )
  if (hour < 4) return 'Selamat malam'
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

export function formatClock(date = new Date(), timeZone = 'Asia/Jakarta') {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDate(date = new Date(), timeZone = 'Asia/Jakarta') {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function levenshtein(a, b) {
  const s = String(a)
  const t = String(b)
  const rows = s.length + 1
  const cols = t.length + 1
  const dist = Array.from({ length: rows }, (_, i) => {
    const row = new Array(cols).fill(0)
    row[0] = i
    return row
  })
  for (let j = 1; j < cols; j++) dist[0][j] = j
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1
      dist[i][j] = Math.min(dist[i - 1][j] + 1, dist[i][j - 1] + 1, dist[i - 1][j - 1] + cost)
    }
  }
  return dist[s.length][t.length]
}

export function findSimilar(input, candidates, maxDistance = 2) {
  const query = String(input || '').toLowerCase()
  if (query.length < 3) return null
  let best = null
  let bestDistance = maxDistance + 1
  for (const candidate of candidates) {
    if (Math.abs(candidate.length - query.length) > maxDistance) continue
    const distance = levenshtein(query, candidate)
    if (distance < bestDistance && distance <= maxDistance) {
      best = candidate
      bestDistance = distance
    }
  }
  return best
}

export function hashString(text) {
  let h = 0
  const str = String(text)
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0
  }
  return h
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
