import { bare, participantJid } from '../../src/utils.js'
import { isBotParticipant } from '../../src/group.js'

export default {
  config: {
    name: 'tagall',
    aliases: ['all', 'everyone'],
    category: 'group',
    description: 'Tag semua anggota grup dengan pengumuman rapi',
    usage: '.tagall <pesan>',
    cooldown: 15,
    groupOnly: true,
    adminOnly: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const participants = meta?.participants || []
    const senderBare = bare(m.sender)

    const targets = participants.filter((p) => {
      if (isBotParticipant(p, m.sock)) return false
      return [p.id, p.phoneNumber, p.lid].filter(Boolean).every((id) => bare(id) !== senderBare)
    })
    if (!targets.length) return '❌ Tidak ada anggota lain di grup ini.'

    const members = targets.map((p) => participantJid(p)).filter(Boolean)
    const note = m.text || m.quotedText || 'Halo semua, mohon diperhatikan ya!'
    const tags = members.map((jid) => `@${bare(jid)}`).join(' ')

    return {
      text: [
        '📢 *PENGUMUMAN*',
        `Dari: @${bare(m.senderMention)}`,
        '',
        note,
        '',
        `━ ${members.length} anggota ━`,
        tags,
      ].join('\n'),
      mentions: [m.senderMention, ...members],
    }
  },
}
