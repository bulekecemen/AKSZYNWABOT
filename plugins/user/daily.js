import { bare, formatRupiah, formatDuration, getTimeGreeting, randInt } from '../../src/utils.js'

const DAILY_COOLDOWN = 24 * 60 * 60 * 1000

export default {
  config: {
    name: 'daily',
    aliases: ['harian', 'claim', 'bonus'],
    category: 'user',
    description: 'Klaim hadiah harian (koin, EXP, potion)',
    usage: '.daily',
    cooldown: 0,
  },
  async run(m) {
    const user = m.db.getUser(m.sender)
    const now = Date.now()
    const last = user.lastDaily || 0

    if (now - last < DAILY_COOLDOWN) {
      const left = last + DAILY_COOLDOWN - now
      return `🕒 *Hadiah harian sudah diklaim*\n\nTunggu *${formatDuration(left)}* lagi untuk klaim berikutnya.`
    }

    const koin = randInt(3000, 8000)
    const exp = randInt(300, 1000)
    const potion = randInt(1, 3)

    user.koin += koin
    user.inventory.potion = (user.inventory.potion || 0) + potion
    user.lastDaily = now
    const level = m.db.addExp(user, exp)
    m.db.saveDatabase()

    const lines = [
      '🎁 *HADIAH HARIAN*',
      '',
      `${getTimeGreeting(new Date(now), m.config.timeZone)}, @${bare(m.senderMention)}!`,
      '',
      `💰 Koin   : +${formatRupiah(koin)}`,
      `✨ EXP    : +${exp}`,
      `🧪 Potion : +${potion}`,
      `🎖️ Level  : ${level.level}`,
    ]
    if (level.leveledUp) lines.push('', `🎉 *Naik level!* Sekarang level ${level.level}.`)
    lines.push('', '_Klaim lagi besok ya!_')
    return { text: lines.join('\n'), mentions: [m.senderMention] }
  },
}
