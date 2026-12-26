import { bare } from '../../src/utils.js'
import { findTargetParticipant, isBotParticipant, statusError } from '../../src/group.js'

export default {
  config: {
    name: 'kick',
    aliases: ['remove', 'tendang'],
    category: 'group',
    description: 'Keluarkan anggota dari grup',
    usage: '.kick @user',
    cooldown: 5,
    groupOnly: true,
    adminOnly: true,
    botAdmin: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const participants = meta?.participants || []
    const target = findTargetParticipant(m, participants)
    if (!target) {
      return `❌ Tag atau reply anggota yang mau dikeluarkan.\nContoh: ${m.prefix}kick @user`
    }
    if (!target.participant) return '❌ Anggota itu tidak ada di grup ini.'
    if (isBotParticipant(target.participant, m.sock)) return '❌ Bot tidak bisa mengeluarkan dirinya sendiri.'
    if (target.participant.admin) return '❌ Admin grup tidak bisa dikeluarkan. Cabut adminnya dulu.'
    if (bare(target.jid) === bare(m.sender)) return '❌ Kamu tidak bisa mengeluarkan dirimu sendiri.'

    const result = await m.sock.groupParticipantsUpdate(m.jid, [target.participant.id], 'remove')
    const error = statusError(result)
    if (error) return `❌ Gagal mengeluarkan anggota (kode ${error}).`
    return { text: `✅ @${bare(target.jid)} telah dikeluarkan dari grup.`, mentions: [target.jid] }
  },
}
