import { getData, saveDatabase } from './database.js'
import { bare } from './utils.js'

// entry: { ids, mentionJid, name, reason, since, expiresAt, scope }
// scope = JID grup (berlaku di grup itu) atau 'global' (berlaku di mana saja).

export function findAfk(ids, scope = 'global') {
  const data = getData()
  const wants = (ids || []).map(bare).filter(Boolean)
  const now = Date.now()
  for (const [key, entry] of Object.entries(data.afk)) {
    if (entry.expiresAt && entry.expiresAt <= now) {
      delete data.afk[key]
      saveDatabase()
      continue
    }
    if (entry.scope !== 'global' && entry.scope !== scope) continue
    if ((entry.ids || []).some((id) => wants.includes(bare(id)))) {
      return { key, ...entry }
    }
  }
  return null
}

export function setAfk({ ids, mentionJid, name, reason, scope = 'global', ms = null }) {
  const data = getData()
  const uniqueIds = [...new Set((ids || []).filter(Boolean))]
  const entry = {
    ids: uniqueIds,
    mentionJid,
    name: name || '',
    reason: reason || 'Tidak ada alasan',
    since: Date.now(),
    expiresAt: ms ? Date.now() + ms : null,
    scope,
  }
  data.afk[`${scope}|${bare(uniqueIds[0])}`] = entry
  saveDatabase()
  return entry
}

export function removeAfk(key) {
  const data = getData()
  if (!data.afk[key]) return false
  delete data.afk[key]
  saveDatabase()
  return true
}

export function listAfk(scope) {
  const data = getData()
  const now = Date.now()
  const entries = []
  for (const [key, entry] of Object.entries(data.afk)) {
    if (entry.expiresAt && entry.expiresAt <= now) {
      delete data.afk[key]
      saveDatabase()
      continue
    }
    if (entry.scope === 'global' || entry.scope === scope) entries.push({ key, ...entry })
  }
  return entries
}
