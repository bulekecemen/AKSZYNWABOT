import { bare, hashString, pick } from '../../src/utils.js'
import { isBotParticipant } from '../../src/group.js'

const QUOTES = [
  'Cinta sejati tidak pernah mengenal jarak 💕',
  'Dua hati yang bersatu takkan terpisahkan 💗',
  'Kalian seperti puzzle yang sempurna 🧩',
  'Match made in heaven! ✨',
  'Chemistry-nya kuat banget! 🔥',
  'Couple goals banget sih kalian 💑',
  'Destiny brought you together 🌟',
  'Perfect match detected! 💘',
]

const LABELS = [
  { min: 90, text: '💍 Jodoh sejati!' },
  { min: 70, text: '💖 Sangat cocok!' },
  { min: 50, text: '💗 Lumayan cocok' },
  { min: 30, text: '💓 Bisa dicoba' },
  { min: 0, text: '💔 Butuh usaha lebih' },
]

function scorePair(nameA, nameB, timeZone) {
  const names = [nameA.toLowerCase().trim(), nameB.toLowerCase().trim()].sort()
  const day = new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date())
  return hashString(`${names.join('|')}|${day}`) % 101
}

function hearts(percent) {
  const filled = Math.round(percent / 20)
  return `${'💖'.repeat(filled)}${'🤍'.repeat(5 - filled)}`
}

export default {
  config: {
    name: 'jodoh',
    aliases: ['match', 'ship'],
    category: 'fun',
    description: 'Hitung kecocokan dua orang (persen jodoh)',
    usage: '.jodoh @user | .jodoh nama1 & nama2',
    cooldown: 5,
  },
  async run(m) {
    let nameA = m.pushName || bare(m.sender)
    let nameB = ''
    let mentions = []

    const raw = m.mentionedJid?.[0] || m.quoted?.sender || null
    if (raw) {
      let targetJid = raw
      if (m.isGroup) {
        try {
          const meta = await m.getGroupMetadata()
          const found = (meta?.participants || []).find((p) =>
            [p.id, p.phoneNumber, p.lid].filter(Boolean).some((id) => bare(id) === bare(raw)),
          )
          if (found) targetJid = found.phoneNumber || found.id || raw
        } catch {}
      }
      if (bare(targetJid) !== bare(m.sender)) {
        nameB = `@${bare(targetJid)}`
        mentions = [targetJid]
      }
    } else if (m.text.includes('&')) {
      const parts = m.text.split('&').map((part) => part.trim()).filter(Boolean)
      if (parts.length === 2) {
        nameA = parts[0]
        nameB = parts[1]
      }
    } else if (m.isGroup) {
      try {
        const meta = await m.getGroupMetadata()
        const others = (meta?.participants || []).filter(
          (p) => !isBotParticipant(p, m.sock) && bare(p.id || p.phoneNumber || '') !== bare(m.sender),
        )
        if (others.length) {
          const target = pick(others)
          const targetJid = target.phoneNumber || target.id
          nameB = `@${bare(targetJid)}`
          mentions = [targetJid]
        }
      } catch {}
    }

    if (!nameB) {
      return [
        '💘 *CEK JODOH*',
        '',
        'Cara pakai:',
        `• ${m.prefix}jodoh @user (atau reply pesannya)`,
        `• ${m.prefix}jodoh Abil & Siti`,
        `• ${m.prefix}jodoh di grup untuk pasangan acak`,
      ].join('\n')
    }

    const percent = scorePair(nameA, nameB, m.config.timeZone)
    const label = LABELS.find((item) => percent >= item.min)

    return {
      text: [
        '💘 *CEK JODOH*',
        '',
        `👤 ${nameA}  ❤️  ${nameB}`,
        '',
        `${hearts(percent)} *${percent}%*`,
        label.text,
        '',
        `_"${pick(QUOTES)}"_`,
      ].join('\n'),
      mentions,
    }
  },
}
