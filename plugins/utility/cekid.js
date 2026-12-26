import { bare } from '../../src/utils.js'
import { resolveTarget } from '../../src/target.js'

function typeLabel(jid) {
  if (!jid) return 'Tidak diketahui'
  if (jid.endsWith('@g.us')) return 'Grup'
  if (jid.endsWith('@newsletter')) return 'Saluran'
  if (jid.endsWith('@broadcast')) return 'Broadcast'
  if (jid.endsWith('@s.whatsapp.net')) return 'Pribadi'
  if (jid.endsWith('@lid')) return 'LID'
  return 'Lainnya'
}

export default {
  config: {
    name: 'cekid',
    aliases: ['idchat', 'jid', 'myid', 'getid'],
    category: 'utility',
    description: 'Tampilkan JID chat, pengirim, dan target',
    usage: '.cekid [@user]',
    cooldown: 3,
  },
  async run(m) {
    const lines = [
      '✨ *CEK ID*',
      '',
      `💬 *Chat* (${typeLabel(m.jid)})`,
      `\`${m.jid}\``,
      `👤 *Pengirim* (${typeLabel(m.senderMention)})`,
      `\`${m.senderMention}\``,
      `📛 *Push name*: ${m.pushName || '-'}`,
    ]

    const target = await resolveTarget(m)
    if (target) {
      const targetJid = target.jid || target.raw
      lines.push('', `🎯 *Target* (${typeLabel(targetJid)})`, `\`${targetJid}\``)
      if (target.participant && target.raw && bare(target.raw) !== bare(targetJid)) {
        lines.push(`↪️ Alias: \`${target.raw}\``)
      }
    }

    lines.push('', '_Gunakan data ini untuk config, whitelist, atau debug._')
    return lines.join('\n')
  },
}
