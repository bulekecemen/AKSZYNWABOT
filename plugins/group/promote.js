import { bare } from '../../src/utils.js'
import { findTargetParticipant, statusError } from '../../src/group.js'

export default {
  config: {
    name: 'promote',
    aliases: ['jadiadmin', 'angkatadmin'],
    category: 'group',
    description: 'Jadikan anggota sebagai admin grup',
    usage: '.promote @user',
    cooldown: 5,
    groupOnly: true,
    adminOnly: true,
    botAdmin: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const target = findTargetParticipant(m, meta?.participants)
    if (!target) {
      return `❌ Tag atau reply anggota yang mau dijadikan admin.\nContoh: ${m.prefix}promote @user`
    }
    if (!target.participant) return '❌ Anggota itu tidak ada di grup ini.'
    if (target.participant.admin) {
      return { text: `ℹ️ @${bare(target.jid)} sudah jadi admin.`, mentions: [target.jid] }
    }

    const result = await m.sock.groupParticipantsUpdate(m.jid, [target.participant.id], 'promote')
    const error = statusError(result)
    if (error) return `❌ Gagal menjadikan admin (kode ${error}).`
    return { text: `✅ @${bare(target.jid)} sekarang jadi *admin* grup.`, mentions: [target.jid] }
  },
}
