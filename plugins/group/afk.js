import { parseDurationFlag, formatDuration, formatClock } from '../../src/utils.js'
import { setAfk } from '../../src/afk.js'

export default {
  config: {
    name: 'afk',
    aliases: ['away', 'sibuk'],
    category: 'group',
    description: 'Atur status AFK (bisa pakai durasi)',
    usage: '.afk [--durasi] <alasan>',
    cooldown: 5,
  },
  async run(m) {
    const { ms, rest } = parseDurationFlag(m.text)
    const reason = rest || 'Tidak ada alasan'
    const scope = m.isGroup ? m.jid : 'global'
    const entry = setAfk({
      ids: [...m.afkIds, m.senderMention, m.sender],
      mentionJid: m.senderMention,
      name: m.pushName,
      reason,
      scope,
      ms,
    })

    const lines = ['💤 *Status AFK diaktifkan*']
    lines.push(`📝 Alasan : ${reason}`)
    lines.push(`🌍 Berlaku: ${m.isGroup ? 'di grup ini' : 'di semua chat'}`)
    if (entry.expiresAt) {
      lines.push(
        `⏳ Durasi : ${formatDuration(ms)} (sampai ${formatClock(new Date(entry.expiresAt), m.config.timeZone)})`,
      )
    }
    lines.push('')
    lines.push('Bot akan memberi tahu orang yang men-tag kamu. Kirim pesan apa saja untuk mencabut AFK.')
    return lines.join('\n')
  },
}
