const ANSWERS = [
  'Ya, tentu saja!',
  'Tidak, sepertinya tidak.',
  'Mungkin saja, coba lagi nanti.',
  'Hmm... aku rasa iya.',
  'Aku ragu, tapi bisa jadi.',
  'Pasti! 100%!',
  'Tidak mungkin.',
  'Bisa jadi, siapa yang tahu?',
  'Menurutku sih iya.',
  'Wah, kayaknya nggak deh.',
  'Tentu, kenapa tidak?',
  'Aku nggak tahu, coba tanya yang lain.',
  'Ya ampun, pasti lah!',
  'Hmm... sepertinya tidak.',
  'Aku yakin iya!',
  'Nggak mungkin banget.',
  'Mungkin, tapi jangan berharap terlalu tinggi.',
  'Iya dong!',
  'Nggak, maaf ya.',
  'Bisa! Semangat!',
]

export default {
  config: {
    name: 'apakah',
    aliases: ['apa'],
    category: 'fun',
    description: 'Tanya bot apakah sesuatu bakal terjadi',
    usage: '.apakah <pertanyaan>',
    cooldown: 3,
  },
  async run(m) {
    const question = m.text.trim()
    if (!question) {
      return `🔮 Tulis pertanyaanmu.\nContoh: ${m.prefix}apakah aku bisa sukses?`
    }
    const answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)]
    return `🔮 *PERTANYAAN*\n${question}\n\n💬 *JAWABAN*\n${answer}`
  },
}
