import { bare, participantJid } from '../../src/utils.js'
import { isBotParticipant } from '../../src/group.js'

export default {
  config: {
    name: 'tagmember',
    aliases: ['memberlist', 'member'],
    category: 'group',
    description: 'Tag semua anggota yang bukan admin',
    usage: '.tagmember [pesan]',
    cooldown: 15,
    groupOnly: true,
    adminOnly: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const membersOnly = (meta?.participants || []).filter((p) => !p.admin && !isBotParticipant(p, m.sock))
    if (!membersOnly.length) return '❌ Semua anggota di grup ini sudah jadi admin.'

    const members = membersOnly.map((p) => participantJid(p)).filter(Boolean)
    const note = m.text || 'Halo semua, ada info dari admin!'
    const tags = members.map((jid) => `@${bare(jid)}`).join(' ')
    return {
      text: `📢 *INFO MEMBER*\n\n${note}\n\n${tags}`,
      mentions: members,
    }
  },
}
