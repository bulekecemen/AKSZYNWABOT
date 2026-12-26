import { getGroup } from './database.js'
import { bare, participantJid } from './utils.js'

// Dipanggil saat ada member masuk / keluar grup.
export async function handleParticipantsUpdate(sock, update) {
  const { id: jid, participants = [], action } = update || {}
  if (!jid || !['add', 'remove'].includes(action)) return

  const settings = getGroup(jid)
  const enabled = action === 'add' ? settings.welcome : settings.goodbye
  if (!enabled) return

  const template = action === 'add' ? settings.welcomeText : settings.goodbyeText
  const list = (participants || []).map((p) => (typeof p === 'string' ? { id: p } : p))

  let subject = 'grup ini'
  try {
    const meta = await sock.groupMetadata(jid)
    if (meta?.subject) subject = meta.subject
  } catch {}

  const mentions = []
  const tags = []
  for (const p of list) {
    const mentionJid = participantJid(p)
    if (!mentionJid) continue
    mentions.push(mentionJid)
    tags.push(`@${bare(mentionJid)}`)
  }
  if (!mentions.length) return

  const text = String(template || '')
    .replaceAll('@user', tags.join(', '))
    .replaceAll('@group', subject)

  try {
    await sock.sendMessage(jid, { text, mentions })
  } catch (err) {
    console.error('[welcome] Gagal mengirim pesan:', err.message)
  }
}
