const GROUPS = {
  panjang: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  berat: { mg: 0.000001, g: 0.001, kg: 1, ton: 1000, oz: 0.0283495, lb: 0.453592 },
  volume: { ml: 0.001, l: 1, m3: 1000, gal: 3.78541, qt: 0.946353, pt: 0.473176, cup: 0.236588, floz: 0.0295735 },
  kecepatan: { 'm/s': 1, 'km/h': 0.277778, mph: 0.44704, knot: 0.514444 },
  data: { b: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 },
  luas: { cm2: 0.0001, m2: 1, km2: 1000000, ha: 10000, acre: 4046.86 },
  waktu: { ms: 0.001, s: 1, menit: 60, jam: 3600, hari: 86400, minggu: 604800, bulan: 2592000, tahun: 31536000 },
}
const TEMPERATURE = new Set(['c', 'f', 'k', 'r'])

function formatNumber(number) {
  if (!Number.isFinite(number)) return '-'
  if (Math.abs(number) >= 1e9 || (Math.abs(number) < 1e-4 && number !== 0)) {
    return number.toExponential(4)
  }
  return number.toLocaleString('id-ID', { maximumFractionDigits: 6 })
}

function convertTemperature(value, from, to) {
  let celsius
  if (from === 'c') celsius = value
  else if (from === 'f') celsius = ((value - 32) * 5) / 9
  else if (from === 'k') celsius = value - 273.15
  else celsius = (value * 5) / 4
  if (to === 'c') return celsius
  if (to === 'f') return (celsius * 9) / 5 + 32
  if (to === 'k') return celsius + 273.15
  return (celsius * 4) / 5
}

function findGroup(from, to) {
  if (TEMPERATURE.has(from) && TEMPERATURE.has(to)) return 'suhu'
  for (const [name, map] of Object.entries(GROUPS)) {
    if (map[from] != null && map[to] != null) return name
  }
  return null
}

export default {
  config: {
    name: 'satuan',
    aliases: ['unit', 'konversi'],
    category: 'utility',
    description: 'Konversi satuan panjang, berat, suhu, data, dan lainnya',
    usage: '.satuan <nilai> <dari> <ke>',
    cooldown: 3,
  },
  async run(m) {
    const args = m.args
    if (args.length < 3) {
      return [
        '📏 *KONVERSI SATUAN*',
        '',
        'Contoh:',
        `• ${m.prefix}satuan 100 km mi`,
        `• ${m.prefix}satuan 25 c f`,
        `• ${m.prefix}satuan 1 gb mb`,
        '',
        'Kategori: panjang, berat, suhu, volume, kecepatan, data, luas, waktu.',
      ].join('\n')
    }

    const value = parseFloat(String(args[0]).replace(',', '.'))
    const from = args[1].toLowerCase()
    const to = args[2].toLowerCase()

    if (!Number.isFinite(value)) return `❌ \`${args[0]}\` bukan angka yang valid.`

    const group = findGroup(from, to)
    if (!group) {
      return `❌ Satuan \`${from}\` → \`${to}\` tidak dikenali atau beda kategori.\nKetik ${m.prefix}satuan untuk lihat contoh.`
    }

    const result = group === 'suhu' ? convertTemperature(value, from, to) : (value * GROUPS[group][from]) / GROUPS[group][to]
    return [
      '📏 *KONVERSI SATUAN*',
      '',
      `📊 Kategori : ${group}`,
      `➡️ Dari     : ${formatNumber(value)} ${from}`,
      `✅ Ke       : *${formatNumber(result)} ${to}*`,
    ].join('\n')
  },
}
