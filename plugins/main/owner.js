export default {
  config: {
    name: 'owner',
    aliases: ['creator', 'adminbot'],
    category: 'main',
    description: 'Kontak owner bot',
    usage: '.owner',
    cooldown: 5,
  },
  async run(m) {
    const owners = m.config.ownerNumbers
    if (!owners.length) {
      return 'Nomor owner belum diatur.\nIsi OWNER_NUMBER di environment, contoh: OWNER_NUMBER=6281234567890'
    }
    const lines = owners.map((number, i) => `${i + 1}. https://wa.me/${number}`)
    return `👑 *Owner bot:*\n${lines.join('\n')}`
  },
}
