import { bare, findParticipant, participantJid } from '../../src/utils.js'

export default {
  config: {
    name: 'groupinfo',
    aliases: ['infogrup', 'gcinfo'],
    category: 'group',
    description: 'Info lengkap tentang grup ini',
    usage: '.groupinfo',
    cooldown: 5,
    groupOnly: true,
  },
  async run(m) {
    const meta = await m.getGroupMetadata()
    const participants = meta?.participants || []
    const admins = participants.filter((p) => p.admin)
    const settings = m.db.getGroup(m.jid)

    const ownerP =
      findParticipant(participants, [meta?.owner, meta?.ownerPn]) ||
      participants.find((p) => p.admin === 'superadmin')
    const ownerJid = ownerP ? participantJid(ownerP) : meta?.ownerPn || ''
    const ownerLine = ownerJid ? `@${bare(ownerJid)}` : 'Tidak diketahui'

    const created = meta?.creation
      ? new Date(meta.creation * 1000).toLocaleDateString('id-ID', {
          timeZone: m.config.timeZone,
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : 'Tidak diketahui'

    const status = meta?.announce ? '🔒 Tertutup (hanya admin)' : '🔓 Terbuka'
    const desc = (meta?.desc || '').trim()
    const shortDesc = desc.length > 250 ? `${desc.slice(0, 250)}…` : desc || '-'
    const flag = (value) => (value ? '✅' : '❌')

    const lines = [
      `👥 *INFO GRUP*`,
      '',
      `📛 Nama     : *${meta?.subject || '-'}*`,
      `🆔 ID       : ${m.jid}`,
      `👑 Owner    : ${ownerLine}`,
      `📅 Dibuat   : ${created}`,
      `🔐 Status   : ${status}`,
      `📝 Deskripsi: ${shortDesc}`,
      '',
      '📊 *ANGGOTA*',
      `• Total : ${participants.length}`,
      `• Admin : ${admins.length}`,
      `• Biasa : ${participants.length - admins.length}`,
      '',
      '⚙️ *FITUR GRUP*',
      `• Welcome  : ${flag(settings.welcome)}`,
      `• Goodbye  : ${flag(settings.goodbye)}`,
      `• Anti-link: ${flag(settings.antilink)}`,
    ]

    const mentions = ownerJid ? [ownerJid] : []
    return { text: lines.join('\n'), mentions }
  },
}
