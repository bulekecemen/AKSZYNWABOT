import { bare, formatRupiah, randInt } from '../../src/utils.js'
import { quizSessions, normalizeAnswer } from './tebakkata.js'

export default {
  config: {
    name: 'jawab',
    aliases: ['answer', 'jwb'],
    category: 'game',
    description: 'Jawab soal tebak kata yang sedang aktif',
    usage: '.jawab <jawaban>',
    cooldown: 0,
  },
  async run(m) {
    const session = quizSessions.get(m.jid)
    if (!session || session.expiresAt <= Date.now()) {
      if (session) quizSessions.delete(m.jid)
      return `❌ Tidak ada soal aktif. Mulai dengan *${m.prefix}tebakkata*.`
    }

    const guess = normalizeAnswer(m.text)
    if (!guess) return `❌ Tulis jawabanmu. Contoh: ${m.prefix}jawab bioskop`

    if (guess !== normalizeAnswer(session.answer)) {
      return `❌ Salah! Coba lagi.\n📝 Petunjuk: ${session.question}`
    }

    clearTimeout(session.timer)
    quizSessions.delete(m.jid)

    const user = m.db.getUser(m.sender)
    const koin = randInt(500, 2000)
    const exp = randInt(100, 300)
    user.koin += koin
    const level = m.db.addExp(user, exp)
    m.db.saveDatabase()

    const lines = [
      `✅ *BENAR!* Jawabannya: *${session.answer}*`,
      '',
      `👤 Dijawab oleh: @${bare(m.senderMention)}`,
      `💰 Koin: +${formatRupiah(koin)}`,
      `✨ EXP : +${exp}`,
    ]
    if (level.leveledUp) lines.push('', `🎉 *Naik level!* Sekarang level ${level.level}.`)
    lines.push('', `Soal berikutnya: *${m.prefix}tebakkata*`)
    return { text: lines.join('\n'), mentions: [m.senderMention] }
  },
}
