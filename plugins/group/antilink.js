import { getBotParticipant } from '../../src/group.js'

export default {
  config: {
    name: 'antilink',
    aliases: ['antilinkgc', 'nolink'],
    category: 'group',
    description: 'Hapus otomatis pesan berisi link dari non-admin',
    usage: '.antilink on|off',
    cooldown: 3,
    groupOnly: true,
    adminOnly: true,
  },
  async run(m) {
    const group = m.db.getGroup(m.jid)
    const action = (m.args[0] || '').toLowerCase()
    const status = group.antilink ? '✅ AKTIF' : '❌ NONAKTIF'
    const usage = [
      `🔗 *Anti-link*: ${status}`,
      '',
      '*Cara pakai:*',
      `• ${m.prefix}antilink on`,
      `• ${m.prefix}antilink off`,
      '',
      'Pesan berisi link dari non-admin akan dihapus. Bot harus jadi admin grup.',
    ].join('\n')

    if (action !== 'on' && action !== 'off') return usage

    group.antilink = action === 'on'
    m.db.saveDatabase()

    if (!group.antilink) return '❌ Anti-link dinonaktifkan untuk grup ini.'

    let botAdmin = false
    try {
      const meta = await m.getGroupMetadata()
      const botP = getBotParticipant(m.sock, meta?.participants || [])
      botAdmin = Boolean(botP?.admin)
    } catch {}

    return botAdmin
      ? '✅ Anti-link diaktifkan. Pesan berisi link dari non-admin akan dihapus.'
      : '⚠️ Anti-link diaktifkan, tapi bot belum jadi admin grup. Jadikan bot admin agar pesan link bisa dihapus.'
  },
}
