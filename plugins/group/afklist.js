import { bare, formatDuration } from '../../src/utils.js'
import { listAfk } from '../../src/afk.js'

export default {
  config: {
    name: 'afklist',
    aliases: ['listafk', 'daftarafk'],
    category: 'group',
    description: 'Lihat daftar anggota yang sedang AFK',
    usage: '.afklist',
    cooldown: 5,
  },
  async run(m) {
    const scope = m.isGroup ? m.jid : 'global'
    const entries = listAfk(scope)
    if (!entries.length) return '🎉 Tidak ada yang sedang AFK di sini.'

    const mentions = []
    const lines = entries.map((entry, i) => {
      const jid = entry.mentionJid || entry.ids?.[0] || ''
      if (jid) mentions.push(jid)
      const left = entry.expiresAt ? ` (sisa ${formatDuration(entry.expiresAt - Date.now())})` : ''
      return `${i + 1}. @${bare(jid)} — ${entry.reason}\n   _${formatDuration(Date.now() - entry.since)} lalu${left}_`
    })

    return {
      text: [`💤 *DAFTAR AFK* (${entries.length})`, '', ...lines].join('\n'),
      mentions,
    }
  },
}
