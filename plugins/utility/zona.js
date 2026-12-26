const ZONE_MAP = {
  jakarta: 'Asia/Jakarta', wib: 'Asia/Jakarta', bandung: 'Asia/Jakarta', surabaya: 'Asia/Jakarta', medan: 'Asia/Jakarta',
  makassar: 'Asia/Makassar', wita: 'Asia/Makassar', bali: 'Asia/Makassar', denpasar: 'Asia/Makassar',
  jayapura: 'Asia/Jayapura', wit: 'Asia/Jayapura',
  singapore: 'Asia/Singapore', sg: 'Asia/Singapore', singapura: 'Asia/Singapore',
  kualalumpur: 'Asia/Kuala_Lumpur', malaysia: 'Asia/Kuala_Lumpur',
  bangkok: 'Asia/Bangkok', thailand: 'Asia/Bangkok',
  tokyo: 'Asia/Tokyo', jepang: 'Asia/Tokyo', japan: 'Asia/Tokyo',
  seoul: 'Asia/Seoul', korea: 'Asia/Seoul',
  beijing: 'Asia/Shanghai', shanghai: 'Asia/Shanghai', china: 'Asia/Shanghai',
  hongkong: 'Asia/Hong_Kong', hk: 'Asia/Hong_Kong',
  delhi: 'Asia/Kolkata', india: 'Asia/Kolkata', mumbai: 'Asia/Kolkata',
  dubai: 'Asia/Dubai', uae: 'Asia/Dubai',
  riyadh: 'Asia/Riyadh', saudi: 'Asia/Riyadh',
  london: 'Europe/London', uk: 'Europe/London',
  paris: 'Europe/Paris', prancis: 'Europe/Paris',
  berlin: 'Europe/Berlin', jerman: 'Europe/Berlin',
  amsterdam: 'Europe/Amsterdam', belanda: 'Europe/Amsterdam',
  madrid: 'Europe/Madrid', spanyol: 'Europe/Madrid',
  rome: 'Europe/Rome', roma: 'Europe/Rome', italia: 'Europe/Rome',
  moscow: 'Europe/Moscow', rusia: 'Europe/Moscow',
  istanbul: 'Europe/Istanbul', turki: 'Europe/Istanbul',
  newyork: 'America/New_York', nyc: 'America/New_York',
  la: 'America/Los_Angeles', losangeles: 'America/Los_Angeles',
  chicago: 'America/Chicago',
  toronto: 'America/Toronto', kanada: 'America/Toronto',
  saopaulo: 'America/Sao_Paulo', brazil: 'America/Sao_Paulo',
  sydney: 'Australia/Sydney', australia: 'Australia/Sydney',
  melbourne: 'Australia/Melbourne',
  auckland: 'Pacific/Auckland', selandia: 'Pacific/Auckland', nz: 'Pacific/Auckland',
  utc: 'UTC', gmt: 'UTC',
}

function resolveZone(input) {
  if (!input) return null
  const key = input.toLowerCase().replace(/[\s_-]/g, '')
  if (ZONE_MAP[key]) return { tz: ZONE_MAP[key], label: input }
  if (input.includes('/')) {
    try {
      new Intl.DateTimeFormat('en', { timeZone: input })
      return { tz: input, label: input }
    } catch {
      return null
    }
  }
  return null
}

export default {
  config: {
    name: 'zona',
    aliases: ['timezone', 'waktukota', 'cekwaktu'],
    category: 'utility',
    description: 'Cek waktu sekarang di kota atau zona waktu lain',
    usage: '.zona <kota>',
    cooldown: 3,
  },
  async run(m) {
    const input = m.text.trim()
    if (!input) {
      return [
        '🕐 *ZONA WAKTU*',
        '',
        'Contoh:',
        `• ${m.prefix}zona jakarta`,
        `• ${m.prefix}zona tokyo`,
        `• ${m.prefix}zona newyork`,
        `• ${m.prefix}zona Asia/Jakarta`,
      ].join('\n')
    }

    const zone = resolveZone(input)
    if (!zone) {
      return `❌ Zona \`${input}\` tidak dikenali.\nCoba nama kota (jakarta, tokyo, london) atau nama IANA (Asia/Jakarta).`
    }

    try {
      const now = new Date()
      const time = now.toLocaleTimeString('id-ID', { timeZone: zone.tz, hour12: false })
      const date = now.toLocaleDateString('id-ID', {
        timeZone: zone.tz,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
      const offset = now
        .toLocaleTimeString('en-US', { timeZone: zone.tz, timeZoneName: 'shortOffset' })
        .split(' ')
        .pop()
      return [
        `🕐 *WAKTU DI ${zone.label.toUpperCase()}*`,
        '',
        `🕒 Jam    : *${time}*`,
        `📅 Tanggal: ${date}`,
        `🌐 UTC    : ${offset}`,
        `🆔 Zona   : \`${zone.tz}\``,
      ].join('\n')
    } catch (err) {
      return `❌ Gagal mengambil waktu: ${err.message}`
    }
  },
}
