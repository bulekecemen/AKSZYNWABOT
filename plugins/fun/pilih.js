import { pick } from '../../src/utils.js'

export default {
  config: {
    name: 'pilih',
    aliases: ['choose', 'random'],
    category: 'fun',
    description: 'Biarkan bot memilih salah satu opsi',
    usage: '.pilih opsi a | opsi b | opsi c',
    cooldown: 2,
  },
  async run(m) {
    const options = m.text
      .split(/\s*\|\s*|\s*,\s*|\s+atau\s+/i)
      .map((option) => option.trim())
      .filter(Boolean)

    if (options.length < 2) {
      return `🤔 Kasih minimal 2 pilihan, pisahkan dengan "|".\nContoh: ${m.prefix}pilih nasi goreng | mie ayam | bakso`
    }

    return `🎲 *Bot memilih:*\n\n➡️ *${pick(options)}*`
  },
}
