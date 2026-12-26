function relativeTime(date) {
  const diff = Date.now() - date.getTime()
  const abs = Math.abs(diff)
  const past = diff > 0
  const unit = (value, name) => `${value} ${name} ${past ? 'lalu' : 'lagi'}`
  if (abs < 60000) return past ? 'baru saja' : 'sebentar lagi'
  if (abs < 3600000) return unit(Math.floor(abs / 60000), 'menit')
  if (abs < 86400000) return unit(Math.floor(abs / 3600000), 'jam')
  if (abs < 2592000000) return unit(Math.floor(abs / 86400000), 'hari')
  if (abs < 31536000000) return unit(Math.floor(abs / 2592000000), 'bulan')
  return unit(Math.floor(abs / 31536000000), 'tahun')
}

function formatDate(date, timeZone) {
  const label = timeZone === 'Asia/Jakarta' ? 'WIB' : timeZone
  return {
    date: date.toLocaleDateString('id-ID', {
      timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    time: `${date.toLocaleTimeString('id-ID', { timeZone, hour12: false })} ${label}`,
    iso: date.toISOString(),
    relative: relativeTime(date),
  }
}

function line(label, value) {
  return `│ ${label.padEnd(10, ' ')}: ${value}`
}

export default {
  config: {
    name: 'epoch',
    aliases: ['timestamp', 'unixtime'],
    category: 'utility',
    description: 'Konversi epoch (Unix time) ke tanggal dan sebaliknya',
    usage: '.epoch [epoch / tanggal]',
    cooldown: 3,
  },
  async run(m) {
    const args = m.text.trim()
    const tz = m.config.timeZone

    if (!args) {
      const now = new Date()
      const t = formatDate(now, tz)
      return [
        '⏰ *WAKTU SEKARANG*',
        '',
        '╭─「 🕒 SEKARANG 」',
        line('Epoch s', Math.floor(now.getTime() / 1000)),
        line('Epoch ms', now.getTime()),
        line('Tanggal', t.date),
        line('Jam', t.time),
        line('ISO', t.iso),
        '╰──────────',
        '',
        `_Coba \`${m.prefix}epoch 1735689600\` atau \`${m.prefix}epoch 2025-01-01\`._`,
      ].join('\n')
    }

    if (/^-?\d+(\.\d+)?$/.test(args)) {
      let ms = Number(args)
      if (Math.abs(ms) < 1e12) ms *= 1000
      const date = new Date(ms)
      if (Number.isNaN(date.getTime())) {
        return `❌ Angka \`${args}\` bukan epoch yang valid.`
      }
      const t = formatDate(date, tz)
      return [
        '⏰ *KONVERSI EPOCH*',
        '',
        '╭─「 📅 HASIL 」',
        line('Epoch', args),
        line('Tanggal', t.date),
        line('Jam', t.time),
        line('ISO', t.iso),
        line('Relatif', t.relative),
        '╰──────────',
        '',
        '_Deteksi otomatis: detik atau milidetik._',
      ].join('\n')
    }

    const date = new Date(args)
    if (Number.isNaN(date.getTime())) {
      return [
        '❌ Format tidak dikenali.',
        '',
        'Contoh:',
        `• ${m.prefix}epoch 1735689600`,
        `• ${m.prefix}epoch 2025-01-01`,
        `• ${m.prefix}epoch 2025-01-01 07:00`,
      ].join('\n')
    }

    const t = formatDate(date, tz)
    return [
      '⏰ *KONVERSI TANGGAL → EPOCH*',
      '',
      '╭─「 📅 HASIL 」',
      line('Tanggal', t.date),
      line('Jam', t.time),
      line('Epoch s', Math.floor(date.getTime() / 1000)),
      line('Epoch ms', date.getTime()),
      line('ISO', t.iso),
      '╰──────────',
    ].join('\n')
  },
}
