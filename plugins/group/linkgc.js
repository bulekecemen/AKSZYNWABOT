export default {
  config: {
    name: 'linkgc',
    aliases: ['linkgrup', 'invitelink'],
    category: 'group',
    description: 'Ambil link undangan grup ini',
    usage: '.linkgc',
    cooldown: 10,
    groupOnly: true,
    adminOnly: true,
  },
  async run(m) {
    const code = await m.sock.groupInviteCode(m.jid)
    if (!code) return '❌ Gagal mengambil link undangan grup.'
    return `🔗 *Link undangan grup ini:*\nhttps://chat.whatsapp.com/${code}\n\n_Jangan bagikan ke orang yang tidak dikenal._`
  },
}
