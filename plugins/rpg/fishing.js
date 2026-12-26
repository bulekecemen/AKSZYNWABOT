import { formatDuration, randInt } from '../../src/utils.js'

const DROPS = [
  { item: 'trash', name: '🗑️ Sampah', weight: 20, exp: 10 },
  { item: 'fish', name: '🐟 Ikan', weight: 45, exp: 80 },
  { item: 'prawn', name: '🦐 Udang', weight: 22, exp: 140 },
  { item: 'octopus', name: '🐙 Gurita', weight: 9, exp: 260 },
  { item: 'shark', name: '🦈 Hiu', weight: 3.5, exp: 700 },
  { item: 'whale', name: '🐳 Paus', weight: 0.5, exp: 1800 },
]
const STAMINA_COST = 15

function rollDrop() {
  const total = DROPS.reduce((sum, drop) => sum + drop.weight, 0)
  let roll = Math.random() * total
  for (const drop of DROPS) {
    roll -= drop.weight
    if (roll <= 0) return drop
  }
  return DROPS[0]
}

export default {
  config: {
    name: 'fishing',
    aliases: ['fish', 'mancing'],
    category: 'rpg',
    description: 'Memancing untuk mendapatkan ikan dan EXP',
    usage: '.fishing',
    cooldown: 45,
  },
  async run(m) {
    const user = m.db.getUser(m.sender)
    if (!m.db.useStamina(user, STAMINA_COST)) {
      const waitMs = Math.ceil((STAMINA_COST - user.stamina) * 15000)
      return `🔋 *Stamina tidak cukup*\n\nButuh ${STAMINA_COST} stamina, punyamu ${user.stamina}.\nTunggu sekitar ${formatDuration(waitMs)} untuk pulih.`
    }
    m.db.refreshStamina(user)

    const caught = rollDrop()
    user.inventory[caught.item] = (user.inventory[caught.item] || 0) + 1
    const exp = caught.exp + randInt(0, 40)
    const level = m.db.addExp(user, exp)
    m.db.saveDatabase()

    const lines = [
      '🎣 *MANCING SELESAI*',
      '',
      `📦 Dapat     : ${caught.name} *+1*`,
      `✨ EXP       : +${exp}`,
      `🔋 Stamina   : -${STAMINA_COST} (sisa ${user.stamina})`,
    ]
    if (level.leveledUp) lines.push('', `🎉 *Naik level!* Sekarang level ${level.level}.`)
    lines.push('', `_Cek inventarismu di ${m.prefix}profile_`)
    return lines.join('\n')
  },
}
