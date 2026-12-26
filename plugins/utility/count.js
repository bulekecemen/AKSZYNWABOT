function countText(text) {
  const str = String(text ?? '')
  const trimmed = str.trim()
  return {
    chars: str.length,
    charsNoSpace: str.replace(/\s/g, '').length,
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    lines: trimmed ? str.split(/\r?\n/).length : 0,
    sentences: trimmed ? (str.match(/[^.!?…]+[.!?…]+/g) || []).length || 1 : 0,
    paragraphs: trimmed ? str.split(/\n\s*\n/).filter((p) => p.trim()).length : 0,
  }
}

function row(label, value) {
  return `│ ${label.padEnd(12, ' ')}: *${value.toLocaleString('id-ID')}*`
}

export default {
  config: {
    name: 'count',
    aliases: ['hitungkata', 'wordcount', 'hitungteks'],
    category: 'utility',
    description: 'Hitung karakter, kata, kalimat, dan baris teks',
    usage: '.count <teks>',
    cooldown: 3,
  },
  async run(m) {
    let text = m.text.trim()
    if (!text && m.quotedText) text = m.quotedText.trim()
    if (!text) {
      return `🔤 Tulis teks setelah perintah, atau reply pesan lalu ketik *${m.prefix}count*.\nContoh: ${m.prefix}count Halo semuanya!`
    }

    const stats = countText(text)
    const preview = text.length > 100 ? `${text.slice(0, 100).replace(/\n/g, ' ')}…` : text.replace(/\n/g, ' ')

    return [
      '🔤 *STATISTIK TEKS*',
      '',
      '╭─「 📊 HITUNGAN 」',
      row('Karakter', stats.chars),
      row('Tanpa spasi', stats.charsNoSpace),
      row('Kata', stats.words),
      row('Kalimat', stats.sentences),
      row('Baris', stats.lines),
      row('Paragraf', stats.paragraphs),
      '╰──────────',
      '',
      `📝 *Preview:* ${preview}`,
    ].join('\n')
  },
}
