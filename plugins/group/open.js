export default {
  config: {
    name: 'open',
    aliases: ['bukagrup', 'opengc'],
    category: 'group',
    description: 'Buka grup supaya semua anggota bisa kirim pesan',
    usage: '.open',
    cooldown: 5,
    groupOnly: true,
    adminOnly: true,
    botAdmin: true,
  },
  async run(m) {
    await m.sock.groupSettingUpdate(m.jid, 'not_announcement')
    return '🔓 *Grup dibuka.* Semua anggota sekarang bisa mengirim pesan.'
  },
}
