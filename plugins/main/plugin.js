import { fileURLToPath } from 'node:url'
import {
  disablePlugin,
  enablePlugin,
  disabledPlugins,
  searchPlugins,
  findPlugin,
  pluginKey,
} from '../../src/loader.js'

const SELF_KEY = pluginKey(fileURLToPath(import.meta.url))

export default {
  config: {
    name: 'plugin',
    aliases: ['plugins', 'toggleplugin'],
    category: 'main',
    description: 'Aktifkan / nonaktifkan plugin tanpa hapus file (khusus owner)',
    usage: '.plugin on|off|list|cari <nama>',
    cooldown: 2,
    ownerOnly: true,
  },
  async run(m) {
    const { args, prefix, config, store } = m
    const sub = (args[0] || '').toLowerCase()
    const query = args.slice(1).join(' ').trim()
    const stateFile = store.state?.file || config.pluginStateFile

    if (!sub || sub === 'help' || sub === 'bantuan') {
      const off = disabledPlugins(store)
      return [
        '🧩 *ATUR PLUGIN*',
        '',
        `• *${prefix}plugin list* — lihat plugin yang nonaktif`,
        `• *${prefix}plugin cari <kata>* — cari plugin (aktif & nonaktif)`,
        `• *${prefix}plugin off <nama>* — matikan plugin`,
        `• *${prefix}plugin on <nama>* — nyalakan lagi`,
        '',
        `Contoh: *${prefix}plugin off eval*`,
        'Nama bisa berupa nama perintah, nama file, atau path, mis. `owner/eval`.',
        'File plugin tidak dihapus. Status disimpan dan dipakai lagi saat bot start.',
        '',
        `Sekarang: ${store.commands.size} perintah aktif, ${off.length} plugin nonaktif.`,
        `Status disimpan di: \`${stateFile}\``,
      ].join('\n')
    }

    if (sub === 'list' || sub === 'daftar') {
      let list = disabledPlugins(store)
      if (query) {
        const q = query.toLowerCase()
        list = list.filter((p) => [p.key, ...p.names, p.category].join(' ').toLowerCase().includes(q))
      }
      if (!list.length) {
        return query
          ? `Tidak ada plugin nonaktif yang cocok dengan *${query}*.`
          : 'Semua plugin aktif. Tidak ada yang dinonaktifkan.'
      }
      const shown = list.slice(0, 80)
      const lines = [`🧩 *PLUGIN NONAKTIF* (${list.length})`, '']
      for (const p of shown) lines.push(`• *${p.primary}* — \`${p.key}\``)
      if (list.length > shown.length) {
        lines.push('', `... dan ${list.length - shown.length} lainnya. Persempit dengan *${prefix}plugin list <kata>*.`)
      }
      lines.push('', `Hidupkan lagi: *${prefix}plugin on <nama>*`)
      return lines.join('\n')
    }

    if (sub === 'cari' || sub === 'search' || sub === 'find') {
      if (!query) return `Tulis kata yang dicari. Contoh: *${prefix}plugin cari download*`
      const found = searchPlugins(store, query)
      if (!found.length) return `Tidak ada plugin yang cocok dengan *${query}*.`
      const shown = found.slice(0, 50)
      const lines = [`🔎 *HASIL CARI "${query}"* (${found.length})`, '']
      for (const p of shown) {
        const status = p.enabled ? '✅' : '⛔'
        lines.push(`${status} *${p.primary}* · ${p.category} · \`${p.key}\``)
      }
      if (found.length > shown.length) {
        lines.push('', `... dan ${found.length - shown.length} lainnya. Persempit kata pencarian.`)
      }
      lines.push('', '✅ aktif · ⛔ nonaktif')
      return lines.join('\n')
    }

    if (sub === 'off' || sub === 'disable' || sub === 'matikan' || sub === 'nonaktifkan') {
      if (!query) return `Sebut nama plugin. Contoh: *${prefix}plugin off eval*`
      const target = findPlugin(store, query)
      if (target?.key === SELF_KEY) {
        return `⛔ Perintah *${prefix}plugin* tidak bisa dimatikan dari dirinya sendiri.`
      }
      const result = disablePlugin(store, query)
      if (!result.ok) {
        if (result.reason === 'sudah nonaktif') return `⛔ Plugin *${query}* sudah nonaktif.`
        if (result.reason === 'tidak ditemukan') {
          const found = searchPlugins(store, query).slice(0, 5).map((p) => p.primary)
          const hint = found.length ? `\nMungkin maksud kamu: ${found.map((n) => `*${n}*`).join(', ')}` : ''
          return `❌ Plugin *${query}* tidak ditemukan.${hint}`
        }
        return `❌ Gagal mematikan *${query}*: ${result.reason}`
      }
      const { entry, saved } = result
      return [
        `⛔ Plugin *${entry.primary}* dimatikan.`,
        `📄 \`${entry.key}\``,
        `Perintah tidak bisa dipakai sampai diaktifkan lagi dengan *${prefix}plugin on ${entry.primary}*.`,
        saved ? '' : '⚠️ Status gagal disimpan ke file; plugin akan aktif lagi saat bot restart.',
        '',
        'Kalau plugin punya proses latar (timer/listener), restart bot agar benar-benar berhenti.',
      ]
        .filter((line, i, arr) => line || arr[i - 1] !== '')
        .join('\n')
    }

    if (sub === 'on' || sub === 'enable' || sub === 'aktifkan' || sub === 'nyalakan') {
      if (!query) return `Sebut nama plugin. Contoh: *${prefix}plugin on eval*`
      const result = await enablePlugin(store, query)
      if (!result.ok) {
        if (result.reason === 'sudah aktif') return `✅ Plugin *${result.entry?.primary || query}* sudah aktif.`
        if (result.reason === 'tidak ditemukan') {
          return `❌ Plugin *${query}* tidak ditemukan. Cek daftar dengan *${prefix}plugin list* atau *${prefix}plugin cari <kata>*.`
        }
        return `❌ Gagal mengaktifkan *${query}*: ${result.reason}`
      }
      const { entry, saved } = result
      return [
        `✅ Plugin *${entry.primary}* aktif lagi.`,
        `📄 \`${entry.key}\``,
        `Coba: *${prefix}${entry.primary}*`,
        saved ? '' : '⚠️ Status gagal disimpan ke file; plugin akan nonaktif lagi saat bot restart.',
      ]
        .filter((line, i, arr) => line || arr[i - 1] !== '')
        .join('\n')
    }

    return `❓ Subperintah tidak dikenal.\nKetik *${prefix}plugin* untuk melihat cara pakai.`
  },
}
