import { findParticipant, normalizeJid, participantJid } from './utils.js'

// Ambil target dari mention atau pesan yang di-reply.
// Mengembalikan { raw, participant, jid } atau null.
export async function resolveTarget(m) {
  const raw = m.mentionedJid?.[0] || m.quoted?.sender || null
  if (!raw) return null
  let participant = null
  if (m.isGroup) {
    try {
      const meta = await m.getGroupMetadata()
      participant = findParticipant(meta?.participants || [], raw)
    } catch {}
  }
  const jid = participant ? participantJid(participant) : normalizeJid(raw)
  return { raw, participant, jid }
}

export function mentionOf(target) {
  return target?.participant ? participantJid(target.participant) : target?.raw || ''
}
