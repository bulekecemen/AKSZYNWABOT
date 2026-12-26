import { bare, participantJid } from '../../src/utils.js'
import { isBotParticipant } from '../../src/group.js'

export default {
  config: {
    name: 'listadmin',
    aliases: ['admins', 'daftaradmin'],
    category: 'group',
    description: 'Lihat daftar admin grup',
    usage: '.listadmin',
    cooldown: 5,
    groupOnly: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const participants = meta?.participants || []
    const admins = participants.filter((p) => p.admin)
    const regular = participants.filter((p) => !p.admin)
    if (!admins.length) return '❌ Grup ini belum punya admin.'

    const lines = admins.map((p, i) => {
      const jid = participantJid(p)
      const role = p.admin === 'superadmin' ? '👑 Owner' : '🛡️ Admin'
      const bot = isBotParticipant(p, m.sock) ? ' (bot)' : ''
      return `${i + 1}. @${bare(jid)} — ${role}${bot}`
    })

    return {
      text: [
        `👥 *ADMIN GRUP* (${admins.length})`,
        '',
        ...lines,
        '',
        `👤 Anggota biasa: ${regular.length}`,
      ].join('\n'),
      mentions: admins.map((p) => participantJid(p)).filter(Boolean),
    }
  },
}
