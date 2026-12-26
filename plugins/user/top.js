import { bare, formatRupiah } from '../../src/utils.js'

const MEDALS = ['🥇', '🥈', '🥉']

export default {
  config: {
    name: 'top',
    aliases: ['leaderboard', 'lb', 'ranking'],
    category: 'user',
    description: 'Papan peringkat pengguna terkaya',
    usage: '.top',
    cooldown: 5,
  },
  async run(m) {
    const data = m.db.getData()
    const users = Object.entries(data.users)
      .map(([jid, user]) => ({ jid, ...user }))
      .filter((user) => (user.koin || 0) > 0 || user.registered)
      .sort((a, b) => (b.koin || 0) - (a.koin || 0) || (b.level || 1) - (a.level || 1))
      .slice(0, 10)

    if (!users.length) {
      return `🏆 Belum ada pengguna di papan peringkat.\nDaftar dengan *${m.prefix}daftar <nama>* lalu kumpulkan koin!`
    }

    const lines = ['🏆 *PAPAN PERINGKAT*', '']
    users.forEach((user, i) => {
      const medal = MEDALS[i] || `${i + 1}.`
      const name = user.name || `@${bare(user.jid)}`
      lines.push(`${medal} *${name}*`)
      lines.push(`   💰 ${formatRupiah(user.koin)} • 🎖️ Lv ${user.level || 1}`)
    })
    return lines.join('\n')
  },
}
