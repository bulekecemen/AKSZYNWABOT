import { bare, participantJid } from '../../src/utils.js'
import { isBotParticipant } from '../../src/group.js'

export default {
  config: {
    name: 'tagadmin',
    aliases: ['adminlist'],
    category: 'group',
    description: 'Tag semua admin grup',
    usage: '.tagadmin [pesan]',
    cooldown: 15,
    groupOnly: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const participants = meta?.participants || []
    const admins = participants.filter((p) => p.admin && !isBotParticipant(p, m.sock))
    if (!admins.length) return '❌ Tidak ada admin di grup ini.'

    const members = admins.map((p) => participantJid(p)).filter(Boolean)
    const note = m.text || 'Mohon diperhatikan, admin sekalian!'
    const tags = members.map((jid) => `@${bare(jid)}`).join(' ')
    return {
      text: `📣 *INFO UNTUK ADMIN*\n\n${note}\n\n${tags}`,
      mentions: members,
    }
  },
}
