import { pick } from '../../src/utils.js'

const CHOICES = ['batu', 'gunting', 'kertas']
const EMOJI = { batu: '✊', gunting: '✌️', kertas: '✋' }
const BEATS = { batu: 'gunting', gunting: 'kertas', kertas: 'batu' }

export default {
  config: {
    name: 'suit',
    aliases: ['suitpvp', 'rps', 'batu'],
    category: 'game',
    description: 'Main batu gunting kertas lawan bot',
    usage: '.suit batu|gunting|kertas',
    cooldown: 2,
  },
  async run(m) {
    const choice = (m.args[0] || '').toLowerCase()
    if (!CHOICES.includes(choice)) {
      return [
        '✊✌️✋ *SUIT — BATU GUNTING KERTAS*',
        '',
        'Pilih senjatamu:',
        `• ${m.prefix}suit batu`,
        `• ${m.prefix}suit gunting`,
        `• ${m.prefix}suit kertas`,
      ].join('\n')
    }

    const bot = pick(CHOICES)
    let result
    if (bot === choice) result = '🤝 *Seri!* Coba lagi.'
    else if (BEATS[choice] === bot) result = '🎉 *Kamu menang!*'
    else result = '🤖 *Bot menang!* Coba lagi.'

    return [
      `✊✌️✋ *SUIT*`,
      '',
      `👤 Kamu : ${EMOJI[choice]} ${choice}`,
      `🤖 Bot  : ${EMOJI[bot]} ${bot}`,
      '',
      result,
    ].join('\n')
  },
}
