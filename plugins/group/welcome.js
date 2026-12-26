export default {
  config: {
    name: ['welcome', 'goodbye'],
    aliases: ['setwelcome', 'setgoodbye'],
    category: 'group',
    description: 'Atur pesan sambutan member baru / keluar grup',
    usage: '.welcome on|off|set <teks>',
    cooldown: 3,
    groupOnly: true,
    adminOnly: true,
  },
  async run(m) {
    const isGoodbye = m.command.startsWith('goodbye')
    const field = isGoodbye ? 'goodbye' : 'welcome'
    const textField = isGoodbye ? 'goodbyeText' : 'welcomeText'
    const label = isGoodbye ? 'Goodbye' : 'Welcome'
    const cmd = isGoodbye ? 'goodbye' : 'welcome'
    const group = m.db.getGroup(m.jid)
    const action = (m.args[0] || '').toLowerCase()

    const usage = [
      `🚪 *${label}*: ${group[field] ? '✅ AKTIF' : '❌ NONAKTIF'}`,
      `📝 Pesan: ${group[textField]}`,
      '',
      '*Cara pakai:*',
      `• ${m.prefix}${cmd} on — aktifkan`,
      `• ${m.prefix}${cmd} off — nonaktifkan`,
      `• ${m.prefix}${cmd} set <teks> — ganti pesan`,
      '',
      'Placeholder: *@user* (nama member) dan *@group* (nama grup).',
    ].join('\n')

    if (!action) return usage

    if (action === 'on' || action === 'off') {
      group[field] = action === 'on'
      m.db.saveDatabase()
      return `${group[field] ? '✅' : '❌'} *${label}* ${group[field] ? 'diaktifkan' : 'dinonaktifkan'} untuk grup ini.`
    }

    if (action === 'set') {
      const template = m.text.slice(m.args[0].length).trim()
      if (!template) {
        return `❌ Tulis pesannya setelah "set".\nContoh: ${m.prefix}${cmd} set Halo @user, selamat datang di @group!`
      }
      if (template.length > 500) return '❌ Pesan terlalu panjang (maks 500 karakter).'
      group[textField] = template
      group[field] = true
      m.db.saveDatabase()
      return `✅ Pesan *${label}* disimpan dan diaktifkan:\n\n${template}`
    }

    return usage
  },
}
