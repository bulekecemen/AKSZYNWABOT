const MAX_INPUT = 50000
const MAX_OUTPUT = 3000

function parseJsonSmart(text) {
  try {
    return { ok: true, data: JSON.parse(text), fixed: false }
  } catch {}

  const trimmed = text.trim()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const fixed = trimmed
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":')
      .replace(/'/g, '"')
    try {
      return { ok: true, data: JSON.parse(fixed), fixed: true }
    } catch {}
  }
  return { ok: false }
}

function describe(data) {
  if (Array.isArray(data)) return `${data.length} item`
  if (data && typeof data === 'object') return `${Object.keys(data).length} key`
  return '1 nilai'
}

export default {
  config: {
    name: 'jsonfmt',
    aliases: ['json', 'prettyjson', 'prettify'],
    category: 'utility',
    description: 'Rapikan dan validasi teks JSON',
    usage: '.json <teks json>',
    cooldown: 3,
  },
  async run(m) {
    let input = m.text.trim()
    if (!input && m.quotedText) input = m.quotedText.trim()
    if (!input) {
      return [
        '🧩 *RAPIKAN JSON*',
        '',
        'Cara pakai:',
        `• ${m.prefix}json {"nama":"Abil","level":3}`,
        `• Reply pesan berisi JSON lalu ketik ${m.prefix}json`,
      ].join('\n')
    }
    if (input.length > MAX_INPUT) return `❌ Teks terlalu panjang (maks ${MAX_INPUT} karakter).`

    const parsed = parseJsonSmart(input)
    if (!parsed.ok) {
      return '❌ JSON tidak valid. Cek tanda kutip, koma, atau kurung yang belum ditutup.'
    }

    let pretty = JSON.stringify(parsed.data, null, 2)
    const truncated = pretty.length > MAX_OUTPUT
    if (truncated) pretty = `${pretty.slice(0, MAX_OUTPUT)}…`

    return [
      '🧩 *JSON FORMATTER*',
      '',
      `📦 Isi: ${describe(parsed.data)}${parsed.fixed ? ' (diperbaiki otomatis)' : ''}`,
      '',
      '```json',
      pretty,
      '```',
      truncated ? '\n_…terpotong karena terlalu panjang._' : '',
    ].join('\n')
  },
}
