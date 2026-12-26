import { bare, findParticipant, participantJid } from './utils.js'

export function botIds(sock) {
  return [sock?.user?.id, sock?.user?.lid, sock?.user?.phoneNumber].filter(Boolean)
}

export function getBotParticipant(sock, participants) {
  return findParticipant(participants || [], botIds(sock))
}

export function isBotParticipant(p, sock) {
  if (!p) return false
  const bots = botIds(sock).map(bare)
  return [p.id, p.phoneNumber, p.lid].filter(Boolean).some((id) => bots.includes(bare(id)))
}

// Cari participant target dari mention atau pesan yang di-reply.
export function findTargetParticipant(m, participants) {
  const raw = m.mentionedJid?.[0] || m.quoted?.sender || null
  if (!raw) return null
  const participant = findParticipant(participants || [], raw)
  return {
    raw,
    participant,
    jid: participant ? participantJid(participant) : raw,
  }
}

export function statusError(result) {
  if (!Array.isArray(result)) return null
  const failed = result.filter((r) => r?.status && String(r.status) !== '200')
  return failed.length ? failed.map((r) => String(r.status)).join(', ') : null
}
