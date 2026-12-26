import os from 'node:os'
import { formatDuration, formatBytes } from '../../src/utils.js'

export default {
  config: {
    name: 'info',
    aliases: ['botinfo', 'runtime', 'status'],
    category: 'main',
    description: 'Info bot dan kondisi server',
    usage: '.info',
    cooldown: 3,
  },
  async run(m) {
    const { config, store, db } = m
    const data = db.getData()
    const totalPlugins = [...store.categories.values()].reduce((sum, list) => sum + list.length, 0)
    const totalUsers = Object.keys(data.users).length
    const totalGroups = Object.keys(data.groups).length
    const memory = process.memoryUsage()
    const cpus = os.cpus() || []
    const owner = config.ownerNumbers.length ? config.ownerNumbers.join(', ') : '(belum diatur)'

    return [
      `🤖 *${config.botName}*`,
      '',
      `╭─「 ℹ️ *BOT* 」`,
      `│ Prefix     : ${config.prefix}`,
      `│ Plugin     : ${totalPlugins} perintah`,
      `│ Owner      : ${owner}`,
      `│ Zona waktu : ${config.timeZone}`,
      `│ Pengguna   : ${totalUsers} terdata`,
      `│ Grup       : ${totalGroups} terdata`,
      '╰──────────',
      '',
      '╭─「 🖥️ *SERVER* 」',
      `│ Aktif      : ${formatDuration(process.uptime() * 1000)}`,
      `│ Node.js    : ${process.version}`,
      `│ Sistem     : ${os.type()} ${os.release()} (${os.arch()})`,
      `│ CPU        : ${cpus.length} core`,
      `│ RAM bot    : ${formatBytes(memory.rss)}`,
      `│ RAM server : ${formatBytes(os.totalmem() - os.freemem())} / ${formatBytes(os.totalmem())}`,
      '╰──────────',
    ].join('\n')
  },
}
