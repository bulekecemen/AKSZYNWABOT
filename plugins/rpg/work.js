import { formatRupiah, formatDuration, pick, randInt } from '../../src/utils.js'

const JOBS = [
  { name: '👨‍🌾 Petani', min: 1000, max: 3000 },
  { name: '🧹 Cleaning Service', min: 2000, max: 5000 },
  { name: '📦 Kurir', min: 3000, max: 7000 },
  { name: '👨‍🍳 Koki', min: 4000, max: 10000 },
  { name: '👨‍💻 Programmer', min: 8000, max: 20000 },
  { name: '👨‍⚕️ Dokter', min: 15000, max: 30000 },
]
const STAMINA_COST = 10

export default {
  config: {
    name: 'work',
    aliases: ['kerja', 'job'],
    category: 'rpg',
    description: 'Bekerja untuk mendapatkan koin dan EXP',
    usage: '.work',
    cooldown: 60,
  },
  async run(m) {
    const user = m.db.getUser(m.sender)
    if (!m.db.useStamina(user, STAMINA_COST)) {
      const waitMs = Math.ceil((STAMINA_COST - user.stamina) * 15000)
      return `🔋 *Stamina tidak cukup*\n\nButuh ${STAMINA_COST} stamina, punyamu ${user.stamina}.\nTunggu sekitar ${formatDuration(waitMs)} untuk pulih.`
    }

    const job = pick(JOBS)
    const salary = randInt(job.min, job.max)
    const exp = Math.max(50, Math.floor(salary / 10))
    user.koin += salary
    const level = m.db.addExp(user, exp)
    m.db.saveDatabase()

    const lines = [
      '💼 *KERJA SELESAI*',
      '',
      `👔 Pekerjaan : ${job.name}`,
      `💵 Gaji      : *+${formatRupiah(salary)}*`,
      `✨ EXP       : +${exp}`,
      `🔋 Stamina   : -${STAMINA_COST} (sisa ${user.stamina})`,
    ]
    if (level.leveledUp) lines.push('', `🎉 *Naik level!* Sekarang level ${level.level}.`)
    return lines.join('\n')
  },
}
