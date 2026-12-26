import { participantJid } from '../../src/utils.js'

export default {
  config: {
    name: 'hidetag',
    aliases: ['ht'],
    category: 'group',
    description: 'Tag semua anggota tanpa menampilkan daftar tag',
    usage: '.hidetag <pesan>',
    cooldown: 15,
    groupOnly: true,
    adminOnly: true,
  },
  async run(m) {
    const text = m.text || m.quotedText
    if (!text) {
      return `💬 Tulis pesan yang mau dikirim, atau reply pesan lalu ketik *${m.prefix}hidetag*.\nContoh: ${m.prefix}hidetag Rapat malam ini jam 8.`
    }
    const meta = await m.getGroupMetadata()
    const members = [...new Set((meta?.participants || []).map((p) => participantJid(p)).filter(Boolean))]
    if (!members.length) return '❌ Tidak ada anggota di grup ini.'
    return {
      text: `${text}\n\n_(${members.length} anggota)_`,
      mentions: members,
    }
  },
}
