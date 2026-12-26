import { formatDuration, randInt } from '../../src/utils.js'

const DROPS = [
  { item: 'rock', name: '🪨 Batu', chance: 80, min: 2, max: 5 },
  { item: 'coal', name: '⚫ Batubara', chance: 50, min: 1, max: 3 },
  { item: 'iron', name: '⛓️ Besi', chance: 30, min: 1, max: 2 },
  { item: 'gold', name: '🥇 Emas', chance: 15, min: 1, max: 1 },
  { item: 'diamond', name: '💠 Berlian', chance: 5, min: 1, max: 1 },
  { item: 'emerald', name: '💚 Emerald', chance: 2, min: 1, max: 1 },
]
const STAMINA_COST = 20

export default {
  config: {
    name: 'mining',
    aliases: ['mine', 'tambang'],
    category: 'rpg',
    description: 'Menambang untuk mendapatkan bijih dan permata',
    usage: '.mining',
    cooldown: 45,
  },
  async run(m) {
    const user = m.db.getUser(m.sender)
    if (!m.db.useStamina(user, STAMINA_COST)) {
      const waitMs = Math.ceil((STAMINA_COST - user.stamina) * 15000)
      return `🔋 *Stamina tidak cukup*\n\nButuh ${STAMINA_COST} stamina, punyamu ${user.stamina}.\nTunggu sekitar ${formatDuration(waitMs)} untuk pulih.`
    }
    m.db.refreshStamina(user)

    const results = []
    for (const drop of DROPS) {
      if (randInt(1, 100) <= drop.chance) {
        const qty = randInt(drop.min, drop.max)
        user.inventory[drop.item] = (user.inventory[drop.item] || 0) + qty
        results.push({ name: drop.name, qty })
      }
    }
    if (!results.length) {
      user.inventory.rock = (user.inventory.rock || 0) + 1
      results.push({ name: '🪨 Batu', qty: 1 })
    }

    const exp = randInt(100, 500)
    const level = m.db.addExp(user, exp)
    m.db.saveDatabase()

    const lines = [
      '⛏️ *MINING SELESAI*',
      '',
      '📦 *Hasil tambang:*',
      ...results.map((r) => `• ${r.name}: *+${r.qty}*`),
      '',
      `✨ EXP     : +${exp}`,
      `🔋 Stamina : -${STAMINA_COST} (sisa ${user.stamina})`,
    ]
    if (level.leveledUp) lines.push('', `🎉 *Naik level!* Sekarang level ${level.level}.`)
    lines.push('', `_Cek inventarismu di ${m.prefix}profile_`)
    return lines.join('\n')
  },
}
