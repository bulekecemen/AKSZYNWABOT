const RATINGS = [
  { score: '10/10', comment: 'Sempurna! Nggak ada duanya!' },
  { score: '9/10', comment: 'Hampir sempurna! Keren banget!' },
  { score: '8/10', comment: 'Bagus banget! Mantap!' },
  { score: '7/10', comment: 'Cukup bagus, di atas rata-rata!' },
  { score: '6/10', comment: 'Lumayan, bisa lebih baik lagi.' },
  { score: '5/10', comment: 'Biasa aja sih, standar.' },
  { score: '4/10', comment: 'Hmm, kurang sedikit.' },
  { score: '3/10', comment: 'Perlu banyak perbaikan.' },
  { score: '2/10', comment: 'Aduh, masih jauh dari bagus.' },
  { score: '1/10', comment: 'Maaf, tapi ini parah.' },
  { score: '100/10', comment: 'LEGEND! Beyond perfect!' },
  { score: '11/10', comment: 'Melebihi ekspektasi!' },
  { score: '69/100', comment: 'Nice...' },
  { score: '420/10', comment: 'BLAZING!' },
  { score: '∞/10', comment: 'Gacor kang' },
  { score: '7.5/10', comment: 'Solid! Good job!' },
  { score: '8.5/10', comment: 'Impressive!' },
  { score: '9.5/10', comment: 'Near perfection!' },
  { score: '-1/10', comment: 'Aku nggak tahu harus ngomong apa...' },
  { score: '???/10', comment: 'Error 404: Rating not found.' },
]

export default {
  config: {
    name: 'rate',
    aliases: ['nilai', 'rating'],
    category: 'fun',
    description: 'Minta bot memberi nilai untuk sesuatu',
    usage: '.rate <sesuatu>',
    cooldown: 3,
  },
  async run(m) {
    const thing = m.text.trim()
    if (!thing) {
      return `⭐ Tulis sesuatu yang mau dinilai.\nContoh: ${m.prefix}rate wajahku`
    }
    const rating = RATINGS[Math.floor(Math.random() * RATINGS.length)]
    return `⭐ *RATING* untuk "${thing}"\n\n📊 Nilai: *${rating.score}*\n💬 ${rating.comment}`
  },
}
