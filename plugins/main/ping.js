import { formatDuration } from '../../src/utils.js'

export default {
  config: {
    name: 'ping',
    aliases: ['p', 'speed', 'latency'],
    category: 'main',
    description: 'Cek kecepatan respons bot',
    usage: '.ping',
    cooldown: 0,
  },
  async run(m) {
    const stamp = Number(m.msg.messageTimestamp) * 1000
    const latency = stamp ? Math.max(1, Date.now() - stamp) : null
    const uptime = formatDuration(process.uptime() * 1000)
    return [
      '🏓 *Pong!*',
      `⚡ Respons: ${latency ? `${latency} ms` : '—'}`,
      `⏱ Aktif: ${uptime}`,
    ].join('\n')
  },
}
