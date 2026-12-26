import { formatDuration, formatClock, getTimeGreeting } from '../../src/utils.js'

const startedAt = Date.now()

const CATEGORY_META = {
  main: { icon: '🏠', title: 'UTAMA' },
  group: { icon: '👥', title: 'GRUP' },
  user: { icon: '👤', title: 'PENGGUNA' },
  rpg: { icon: '⛏️', title: 'EKONOMI & RPG' },
  game: { icon: '🎮', title: 'GAME' },
  fun: { icon: '🎉', title: 'HIBURAN' },
  utility: { icon: '🧰', title: 'UTILITAS' },
}

export default {
  config: {
    name: 'menu',
    aliases: ['help', 'bantuan', 'commands'],
    category: 'main',
    description: 'Tampilkan daftar semua perintah',
    usage: '.menu',
    cooldown: 3,
  },
  async run(m) {
    const { config, prefix, store, pushName, sender } = m
    const user = m.db.getUser(sender)
    const name = user.name || pushName || 'Kak'
    const now = new Date()
    const total = [...store.categories.values()].reduce((sum, list) => sum + list.length, 0)

    const lines = []
    lines.push(`╭─「 *${String(config.botName).toUpperCase()}* 」`)
    lines.push(`│ 👋 ${getTimeGreeting(now, config.timeZone)}, ${name}`)
    lines.push(`│ 🕒 ${formatClock(now, config.timeZone)} • aktif ${formatDuration(Date.now() - startedAt)}`)
    lines.push(`│ 🧩 ${total} perintah • prefix *${prefix}*`)
    lines.push('╰──────────────')

    const order = ['main', 'group', 'user', 'rpg', 'game', 'fun', 'utility']
    const categories = [
      ...order.filter((c) => store.categories.has(c)),
      ...[...store.categories.keys()].filter((c) => !order.includes(c)),
    ]

    for (const category of categories) {
      const entries = store.categories.get(category) || []
      const visible = entries.filter((entry) => !entry.config.hidden)
      if (!visible.length) continue
      const meta = CATEGORY_META[category] || { icon: '📦', title: category.toUpperCase() }
      lines.push('')
      lines.push(`${meta.icon} *${meta.title}*`)
      for (const entry of visible) {
        lines.push(`│ • *${prefix}${entry.primary}* — ${entry.config.description || '-'}`)
      }
    }

    lines.push('')
    lines.push(`_Ketik ${prefix}ping untuk cek kecepatan bot._`)
    return lines.join('\n')
  },
}
