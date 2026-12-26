const MAX_OUTPUT = 3000
const ENCODE_MODES = ['encode', 'enc', 'e']
const DECODE_MODES = ['decode', 'dec', 'd']

function truncate(text) {
  if (text.length <= MAX_OUTPUT) return { text, truncated: false }
  return { text: `${text.slice(0, MAX_OUTPUT)}…`, truncated: true }
}

export default {
  config: {
    name: 'base64',
    aliases: ['b64'],
    category: 'utility',
    description: 'Encode teks ke base64 atau decode kembali',
    usage: '.base64 encode|decode <teks>',
    cooldown: 3,
  },
  async run(m) {
    const mode = (m.args[0] || '').toLowerCase()
    const isEncode = ENCODE_MODES.includes(mode)
    const isDecode = DECODE_MODES.includes(mode)
    const usage = [
      '🔐 *BASE64*',
      '',
      'Cara pakai:',
      `• ${m.prefix}base64 encode <teks>`,
      `• ${m.prefix}base64 decode <base64>`,
      `• Reply pesan lalu ketik ${m.prefix}base64 encode / decode`,
      '',
      'Contoh:',
      `${m.prefix}base64 encode Halo dunia`,
    ].join('\n')

    if (!isEncode && !isDecode) return usage

    let input = m.text.slice(m.args[0].length).trim()
    if (!input && m.quotedText) input = m.quotedText.trim()
    if (!input) return usage

    let output
    if (isDecode) {
      const clean = input.replace(/\s+/g, '')
      if (!clean || clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) {
        return '❌ Teks itu bukan base64 yang valid.'
      }
      output = Buffer.from(clean, 'base64').toString('utf8')
      if (output.includes('\uFFFD')) return '❌ Gagal decode: hasilnya bukan teks yang valid.'
    } else {
      output = Buffer.from(input, 'utf8').toString('base64')
    }

    const { text, truncated } = truncate(output)
    return [
      `🔐 *BASE64 ${isDecode ? 'DECODE' : 'ENCODE'}*`,
      '',
      '```',
      text,
      '```',
      truncated ? '\n_…terpotong karena terlalu panjang._' : '',
    ].join('\n')
  },
}
