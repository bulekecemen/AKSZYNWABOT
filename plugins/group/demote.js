import { bare } from '../../src/utils.js'
import { findTargetParticipant, isBotParticipant, statusError } from '../../src/group.js'

export default {
  config: {
    name: 'demote',
    aliases: ['cabutadmin', 'turunadmin'],
    category: 'group',
    description: 'Cabut status admin seorang anggota',
    usage: '.demote @user',
    cooldown: 5,
    groupOnly: true,
    adminOnly: true,
    botAdmin: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const target = findTargetParticipant(m, meta?.participants)
    if (!target) {
      return `❌ Tag atau reply admin yang mau dicabut statusnya.\nContoh: ${m.prefix}demote @user`
    }
    if (!target.participant) return '❌ Anggota itu tidak ada di grup ini.'
    if (!target.participant.admin) {
      return { text: `ℹ️ @${bare(target.jid)} memang bukan admin.`, mentions: [target.jid] }
    }
    if (target.participant.admin === 'superadmin') {
      return '❌ Owner grup tidak bisa dicabut statusnya.'
    }
    if (isBotParticipant(target.participant, m.sock)) {
      return '❌ Bot tidak bisa mencabut status admin dirinya sendiri.'
    }

    const result = await m.sock.groupParticipantsUpdate(m.jid, [target.participant.id], 'demote')
    const error = statusError(result)
    if (error) return `❌ Gagal mencabut admin (kode ${error}).`
    return { text: `✅ Status admin @${bare(target.jid)} sudah dicabut.`, mentions: [target.jid] }
  },
}
