import { bare, formatRupiah, progressBar } from '../../src/utils.js'
import { resolveTarget } from '../../src/target.js'

export default {
  config: {
    name: 'profile',
    aliases: ['profil', 'me', 'akun', 'koin'],
    category: 'user',
    description: 'Lihat profil, level, koin, dan stamina',
    usage: '.profile [@user]',
    cooldown: 3,
  },
  async run(m) {
    const target = await resolveTarget(m)
    const jid = target ? target.jid : m.sender
    const user = m.db.getUser(jid)
    m.db.refreshStamina(user)

    const memberName = target?.participant?.name || target?.participant?.notify
    const name = user.name || memberName || (target ? bare(target.jid) : m.pushName) || 'Tanpa nama'
    const progress = m.db.levelProgress(user)
    const rank = m.db.getUserRank(jid)
    const inventory = Object.entries(user.inventory || {}).filter(([, qty]) => Number(qty) > 0)

    const lines = [
      '👤 *PROFIL PENGGUNA*',
      '',
      `📛 Nama    : *${name}*`,
      `🎖️ Level   : ${progress.level}`,
      `✨ EXP     : ${progress.exp}/${progress.need} ${progressBar(progress.percent)}`,
      `💰 Koin    : ${formatRupiah(user.koin)}`,
      `🔋 Stamina : ${m.db.refreshStamina(user)}/100`,
      `📅 Status  : ${user.registered ? '✅ Terdaftar' : `❌ Belum daftar (${m.prefix}daftar <nama>)`}`,
    ]
    if (rank) lines.push(`🏆 Peringkat: #${rank.rank} dari ${rank.total} pengguna`)

    if (inventory.length) {
      lines.push('', '🎒 *Inventaris*')
      for (const [item, qty] of inventory) lines.push(`• ${item}: ${qty}`)
    }

    return { text: lines.join('\n'), mentions: [jid] }
  },
}
