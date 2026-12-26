const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]
const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function parseMonth(text) {
  if (!text) return null
  const lower = String(text).toLowerCase()
  const index = MONTHS.findIndex((name) => name.toLowerCase().startsWith(lower))
  if (index >= 0) return index
  const number = parseInt(text, 10)
  if (number >= 1 && number <= 12) return number - 1
  return null
}

function buildCalendar(year, month, today) {
  const firstDay = new Date(year, month, 1).getDay()
  const lastDate = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push('')

  for (let day = 1; day <= lastDate; day++) {
    const isToday = today.year === year && today.month === month && today.day === day
    cells.push(isToday ? `${String(day).padStart(2)}*` : String(day).padStart(3))
  }
  while (cells.length % 7 !== 0) cells.push('')

  const lines = [DAYS.map((d) => d.padEnd(3)).join(' ')]
  for (let i = 0; i < cells.length; i += 7) {
    lines.push(cells.slice(i, i + 7).map((cell) => cell.padEnd(3)).join(' ').trimEnd())
  }
  return lines
}

export default {
  config: {
    name: 'kalender',
    aliases: ['calendar', 'cal'],
    category: 'utility',
    description: 'Tampilkan kalender bulan berjalan atau bulan tertentu',
    usage: '.kalender [bulan] [tahun]',
    cooldown: 3,
  },
  async run(m) {
    const now = new Date()
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: m.config.timeZone }).format(now)
    const [ty, tm, td] = todayStr.split('-').map(Number)
    const today = { year: ty, month: tm - 1, day: td }

    let month = today.month
    let year = today.year
    const args = m.args

    if (args.length > 0) {
      const parsedMonth = parseMonth(args[0])
      if (parsedMonth === null) {
        return `❌ Bulan \`${args[0]}\` tidak valid. Pakai nama bulan (Januari…Desember) atau angka 1–12.`
      }
      month = parsedMonth
      if (args[1]) {
        year = parseInt(args[1], 10)
        if (!Number.isFinite(year) || year < 1970 || year > 2100) {
          return '❌ Tahun harus antara 1970 dan 2100.'
        }
      }
    }

    const lines = buildCalendar(year, month, today)
    return [
      `📅 *KALENDER ${MONTHS[month].toUpperCase()} ${year}*`,
      '',
      '```',
      ...lines,
      '```',
      '',
      '_Tanda * = hari ini._',
    ].join('\n')
  },
}
