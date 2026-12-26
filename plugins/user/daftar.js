import { formatRupiah } from '../../src/utils.js'

const BONUS_KOIN = 5000
const BONUS_EXP = 300

export default {
  config: {
    name: 'daftar',
    aliases: ['register', 'reg'],
    category: 'user',
    description: 'Daftar sebagai pengguna bot dan dapat bonus',
    usage: '.daftar <nama>',
    cooldown: 0,
  },
  async run(m) {
    const user = m.db.getUser(m.sender)
    if (user.registered) {
      return [
        '✅ Kamu sudah terdaftar!',
        '',
        `📛 Nama  : *${user.name}*`,
        `💰 Koin  : ${formatRupiah(user.koin)}`,
        `🎖️ Level : ${user.level}`,
        '',
        `Ketik *${m.prefix}profile* untuk lihat profil lengkap.`,
      ].join('\n')
    }

    const name = m.text.trim()
    if (!name) {
      return `📝 Tulis nama kamu setelah perintah.\nContoh: ${m.prefix}daftar Abil`
    }
    if (name.length < 2 || name.length > 30) {
      return '❌ Nama harus 2 sampai 30 karakter.'
    }

    user.registered = true
    user.name = name
    user.koin += BONUS_KOIN
    const level = m.db.addExp(user, BONUS_EXP)
    m.db.saveDatabase()

    return [
      '🎉 *PENDAFTARAN BERHASIL*',
      '',
      `📛 Nama  : *${name}*`,
      `💰 Bonus : +${formatRupiah(BONUS_KOIN)}`,
      `✨ EXP   : +${BONUS_EXP}`,
      `🎖️ Level : ${level.level}`,
      '',
      `Sekarang kamu bisa pakai *${m.prefix}daily* untuk hadiah harian dan *${m.prefix}work* untuk mencari koin.`,
    ].join('\n')
  },
}
