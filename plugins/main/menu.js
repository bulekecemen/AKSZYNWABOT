import { formatDuration, formatClock, getTimeGreeting } from '../../src/utils.js'

const startedAt = Date.now()

const CATEGORY_EMOJIS = {
  owner: '👑', main: '🏠', utility: '🔧', tools: '🛠️', fun: '🎮', game: '🎯',
  group: '👥', download: '📥', downloader: '📥', search: '🔍', sticker: '🖼️',
  media: '🎬', ai: '🤖', info: 'ℹ️', user: '📊', rpg: '⚔️', religi: '☪️',
  islamic: '☪️', maker: '🎨', canvas: '🎨', random: '🎲', panel: '🖥️', vps: '🌊',
  ephoto: '🎨', jpm: '📢', pushkontak: '📱', store: '🛒', premium: '💎',
  cek: '🔎', economy: '💰', stalker: '🕵️', anime: '🌸', asupan: '📺',
  quotes: '💬', primbon: '🔮', tts: '🔊', convert: '🔄', clan: '🏰', nsfw: '🔞',
}

const CATEGORY_ORDER = [
  'owner', 'main', 'utility', 'tools', 'fun', 'game', 'download', 'downloader',
  'search', 'sticker', 'media', 'ai', 'group', 'religi', 'islamic', 'info',
  'cek', 'economy', 'user', 'rpg', 'canvas', 'maker', 'random', 'premium',
  'ephoto', 'jpm', 'pushkontak', 'panel', 'store', 'anime', 'asupan', 'quotes',
  'primbon', 'tts', 'convert', 'stalker', 'clan', 'nsfw', 'other',
]

function toSmallCaps(text) {
  const smallCaps = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
    j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
    s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
  }
  return String(text).toLowerCase().split('').map((c) => smallCaps[c] || c).join('')
}

function formatFullDate(now, timeZone) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: timeZone || 'Asia/Jakarta',
    }).format(now)
  } catch {
    return formatClock(now, timeZone)
  }
}

function visibleEntries(store, category) {
  const list = store.categories.get(category) || []
  return list.filter((entry) => !entry.config.hidden)
}

function sortedCategories(store, isOwner) {
  const keys = [...store.categories.keys()].filter((category) => {
    if (category === 'owner' && !isOwner) return false
    return visibleEntries(store, category).length > 0
  })
  const rank = (category) => {
    const i = CATEGORY_ORDER.indexOf(category)
    return i === -1 ? 999 : i
  }
  return keys.sort((a, b) => rank(a) - rank(b))
}

function buildMenuText(m) {
  const { config, prefix, store, db, pushName, sender } = m
  const botName = config.botName || 'AKSZYN'
  const ownerName = config.ownerName || 'AKSZYN'
  const now = new Date()
  const user = db.getUser(sender) || {}
  const data = db.getData() || {}
  const totalUsers = Object.keys(data.users || {}).length
  const name = pushName || user.name || 'User'
  const role = m.isOwner ? '👑 Owner' : m.isPremium ? '💎 Premium' : '👤 User'
  const limit = m.isOwner || m.isPremium ? '∞ Unlimited' : (user.limit ?? 25)

  let txt = `Hai *@${name}* 🪸\n\n`
  txt += `Aku ${botName}, bot WhatsApp yang siap bantu kamu.  \n\n`
  txt += 'Kamu bisa pakai aku buat cari info, ambil data, atau bantu hal-hal sederhana langsung lewat WhatsApp — praktis tanpa ribet.\n\n'

  txt += '╭─〔 🤖 *ʙᴏᴛ ɪɴꜰᴏ* 〕\n'
  txt += `*│* 🖐 ɴᴀᴍᴀ     : *${botName}*\n`
  txt += `*│* 🔑 ᴠᴇʀsɪ    : *v${config.version || '5.1.0'}*\n`
  txt += `*│* ⚙️ ᴍᴏᴅᴇ     : *${String(config.mode || 'public').toUpperCase()}*\n`
  txt += `*│* 🧶 ᴘʀᴇꜰɪx    : *[ ${prefix} ]*\n`
  txt += `*│* ⏱ ᴜᴘᴛɪᴍᴇ   : *${formatDuration(Date.now() - startedAt)}*\n`
  txt += `*│* 👥 ᴛᴏᴛᴀʟ    : *${totalUsers} Users*\n`
  txt += '*│* 🏷 ɢʀᴏᴜᴘ     : *MD*\n'
  txt += `*│* 👑 ᴏᴡɴᴇʀ    : *${ownerName}*\n`
  txt += '╰────────────────⬣\n\n'

  txt += '╭─〔 👤 *ᴜsᴇʀ ɪɴꜰᴏ* 〕\n'
  txt += `*│* 🙋 ɴᴀᴍᴀ     : *${name}*\n`
  txt += `*│* 🎭 ʀᴏʟᴇ     : *${role}*\n`
  txt += `*│* 🎟 ʟɪᴍɪᴛ    : *${limit}*\n`
  txt += `*│* 🕒 ᴡᴀᴋᴛᴜ    : *${formatClock(now, config.timeZone)} WIB*\n`
  txt += `*│* 📅 ᴛᴀɴɢɢᴀʟ  : *${formatFullDate(now, config.timeZone)}*\n`
  txt += '╰────────────────⬣\n\n'

  txt += '📂 *ᴅᴀꜰᴛᴀʀ ᴍᴇɴᴜ*\n'
  for (const category of sortedCategories(store, m.isOwner)) {
    const emoji = CATEGORY_EMOJIS[category] || '📁'
    txt += `- \`◦\` ${prefix}menu ${category} ${emoji}\n`
  }
  txt += `\n_Ketik ${prefix}menu <kategori> untuk melihat perintahnya._`
  return txt
}

function buildCategoryText(m, category) {
  const { prefix, store } = m
  const entries = visibleEntries(store, category)
  if (!entries.length) return null
  const emoji = CATEGORY_EMOJIS[category] || '📁'
  const lines = []
  lines.push(`📂 *ᴍᴇɴᴜ ${toSmallCaps(category)}* ${emoji}`)
  lines.push(`🧩 ${entries.length} perintah • prefix *${prefix}*`)
  lines.push('╭────────────────')
  for (const entry of entries) {
    lines.push(`│ • *${prefix}${entry.primary}* — ${entry.config.description || '-'}`)
  }
  lines.push('╰────────────────')
  lines.push(`_Kembali ke daftar: ${prefix}menu_`)
  return lines.join('\n')
}

let imageCache = { url: '', at: 0, value: null }

async function fetchMenuImage(config) {
  const url = config.assets?.images?.nakano
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return null
  if (imageCache.url === url && imageCache.value && Date.now() - imageCache.at < 10 * 60 * 1000) {
    return imageCache.value
  }
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return null
    const type = res.headers.get('content-type') || ''
    if (type && !type.startsWith('image/')) return null
    const value = { buffer: Buffer.from(await res.arrayBuffer()), mimetype: type.startsWith('image/') ? type : 'image/jpeg' }
    imageCache = { url, at: Date.now(), value }
    return value
  } catch {
    return null
  }
}

async function sendMenu(m, text) {
  const { sock, config, jid, sender } = m
  const botName = config.botName || 'AKSZYN'
  const website = config.info?.website || 'https://github.com/bulekecemen/AKSZYNWABOT'
  const preview = {
    mentionedJid: [sender],
    forwardingScore: 9,
    isForwarded: true,
    linkPreview: {
      'matched-text': website,
      title: botName,
      description: 'BOT WHATSAPP MULTI DEVICE',
      previewType: 0,
    },
  }
  const quote = {
    key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', id: 'AKSZYN' },
    message: {
      contactMessage: {
        displayName: `🪸 ${botName}`,
        vcard: 'BEGIN:VCARD\nVERSION:3.0\nN:AKSZYN;;;;\nFN:AKSZYN\nEND:VCARD',
      },
    },
  }
  const image = await fetchMenuImage(config)
  if (image) {
    try {
      await sock.sendMessage(
        jid,
        {
          document: image.buffer,
          mimetype: image.mimetype,
          fileName: 'AKSZYN',
          caption: text,
          contextInfo: preview,
        },
        { quoted: quote },
      )
      return
    } catch (err) {
      console.error('[menu] Gagal kirim menu bergambar, pakai teks:', err.message || err)
    }
  }
  await m.reply(text)
}

export default {
  config: {
    name: 'menu',
    aliases: ['help', 'bantuan', 'commands', 'm'],
    category: 'main',
    description: 'Menampilkan menu utama bot',
    usage: '.menu',
    cooldown: 3,
  },
  async run(m) {
    const requested = String(m.args?.[0] || '').toLowerCase()
    if (requested) {
      const text = buildCategoryText(m, requested)
      if (!text) {
        return `❌ Kategori *${requested}* tidak ada atau kosong.\nKetik ${m.prefix}menu untuk daftar kategori.`
      }
      await sendMenu(m, text)
      return
    }
    const text = buildMenuText(m)
    await sendMenu(m, text)
  },
}
