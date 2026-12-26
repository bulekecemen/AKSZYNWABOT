export default {
  config: {
    name: 'close',
    aliases: ['tutupgrup', 'closegc'],
    category: 'group',
    description: 'Tutup grup supaya hanya admin yang bisa kirim pesan',
    usage: '.close',
    cooldown: 5,
    groupOnly: true,
    adminOnly: true,
    botAdmin: true,
  },
  async run(m) {
    await m.sock.groupSettingUpdate(m.jid, 'announcement')
    return '🔒 *Grup ditutup.* Sekarang hanya admin yang bisa mengirim pesan.'
  },
}
