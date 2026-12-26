import { normalizeMessageContent } from '@whiskeysockets/baileys'
import * as db from './database.js'
import { findAfk, removeAfk } from './afk.js'
import { findCommand, allCommandNames } from './loader.js'
import { enrichMessage, getLegacyDb } from './compat.js'
import {
  bare,
  isGroupJid,
  findParticipant,
  participantJid,
  formatDuration,
  findSimilar,
} from './utils.js'

const cooldowns = new Map()
const GROUP_META_TTL = 10 * 1000
const groupMetaCache = new Map()
const LINK_REGEX = /(https?:\/\/|www\.|chat\.whatsapp\.com|t\.me\/|wa\.me\/|bit\.ly\/)/i

function getContent(msg) {
  if (!msg?.message) return null
  try {
    return normalizeMessageContent(msg.message) || null
  } catch {
    return null
  }
}

function extractText(content) {
  if (!content) return ''
  return (
    content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    ''
  )
}

function getContextInfo(content) {
  if (!content) return null
  for (const key of Object.keys(content)) {
    const info = content[key]?.contextInfo
    if (info) return info
  }
  return null
}

function botIds(sock) {
  return [sock?.user?.id, sock?.user?.lid, sock?.user?.phoneNumber].filter(Boolean)
}

function uniqueBares(list) {
  return [...new Set(list.filter(Boolean).map(bare).filter(Boolean))]
}

async function sendReply(sock, jid, msg, content, options = {}) {
  const payload = typeof content === 'string' ? { text: content } : { ...content }
  // Plugin lama kadang mengirim mentions langsung sebagai array.
  const mentions = Array.isArray(options) ? options : options?.mentions
  // mentions harus ada di dalam payload pesan, bukan di options Baileys.
  if (mentions && !payload.mentions) payload.mentions = mentions
  return sock.sendMessage(jid, payload, { quoted: msg })
}

async function getGroupMetadataCached(sock, jid) {
  const cached = groupMetaCache.get(jid)
  if (cached && Date.now() - cached.at < GROUP_META_TTL) return cached.meta
  try {
    const meta = await sock.groupMetadata(jid)
    if (groupMetaCache.size > 200) groupMetaCache.clear()
    groupMetaCache.set(jid, { meta, at: Date.now() })
    return meta
  } catch (err) {
    if (cached) return cached.meta
    throw err
  }
}

async function enforceAntilink(sock, msg, data) {
  const { jid, text, senderCandidates, isOwner, getMeta } = data
  if (!isGroupJid(jid) || !text) return
  const group = db.getGroup(jid)
  if (!group.antilink || isOwner) return
  if (!LINK_REGEX.test(text)) return

  let meta
  try {
    meta = await getMeta()
  } catch {
    return
  }
  const participants = meta?.participants || []
  const senderP = findParticipant(participants, senderCandidates)
  if (senderP?.admin) return
  const botP = findParticipant(participants, botIds(sock))
  if (!botP?.admin) return

  const mentionJid = senderP ? participantJid(senderP) : senderCandidates[0]
  try {
    await sock.sendMessage(jid, { delete: msg.key })
    await sock.sendMessage(jid, {
      text: `🚫 *Anti-link aktif!*\nPesan dari @${bare(mentionJid)} dihapus karena berisi link.`,
      mentions: [mentionJid],
    })
  } catch (err) {
    console.error('[antilink] Gagal menghapus pesan:', err.message)
  }
}

export async function handleMessage(sock, msg, store, config) {
  const key = msg.key
  const jid = key?.remoteJid
  if (!jid) return
  if (jid === 'status@broadcast' || jid.endsWith('@broadcast') || jid.endsWith('@newsletter')) return

  const content = getContent(msg)
  if (!content) return
  // Abaikan reaction, poll update, dan pesan protokol (tanpa teks).
  if (content.reactionMessage || content.protocolMessage) return

  const text = extractText(content).trim()
  const ctxInfo = getContextInfo(content)
  const isGroup = isGroupJid(jid)
  const prefix = config.prefix || ''
  const fromMe = Boolean(key.fromMe)
  const selfIds = uniqueBares(botIds(sock))

  // Pesan dari nomor bot sendiri hanya diproses jika itu perintah owner
  // (misalnya chat ke diri sendiri). Balasan bot tidak diawali prefix, jadi aman.
  if (fromMe) {
    const ownerSelf = selfIds.some((id) => config.ownerNumbers.includes(id))
    if (!ownerSelf || !prefix || !text.startsWith(prefix)) return
  }

  const senderRaw = fromMe
    ? selfIds[0] || ''
    : isGroup
      ? key.participant || key.participantAlt || ''
      : key.remoteJidAlt || jid
  if (!senderRaw) return

  const senderCandidates = fromMe
    ? selfIds
    : uniqueBares([key.participant, key.participantAlt, jid, key.remoteJidAlt])
  if (!senderCandidates.length) return

  const isOwner =
    config.ownerNumbers.length > 0 && senderCandidates.some((id) => config.ownerNumbers.includes(id))

  const mentionedJid = (ctxInfo?.mentionedJid || []).filter(Boolean)
  const quoted = ctxInfo?.quotedMessage
    ? {
        message: normalizeMessageContent(ctxInfo.quotedMessage),
        sender: ctxInfo.participant || '',
        id: ctxInfo.stanzaId || '',
      }
    : null
  const quotedText = quoted ? extractText(quoted.message) : ''
  const scope = isGroup ? jid : 'global'
  // Untuk AFK, JID grup tidak boleh ikut jadi identitas pengirim.
  const afkIds = isGroup ? senderCandidates.filter((id) => id !== bare(jid)) : senderCandidates

  let metaPromise = null
  const getMeta = () => {
    if (!isGroup) return Promise.resolve(null)
    if (!metaPromise) {
      metaPromise = getGroupMetadataCached(sock, jid).catch((err) => {
        metaPromise = null
        throw err
      })
    }
    return metaPromise
  }

  for (const entry of Object.keys(groupMetaCache)) {
    const cached = groupMetaCache.get(entry)
    if (Date.now() - cached.at > 60_000) groupMetaCache.delete(entry)
  }

  // ── AFK: user yang AFK mengirim pesan → status AFK dicabut ────────────────
  const senderAfk = findAfk(afkIds, scope)
  if (senderAfk) {
    removeAfk(senderAfk.key)
    let mentionJid = isGroup ? key.participantAlt || key.participant || jid : senderRaw
    if (isGroup) {
      try {
        const meta = await getMeta()
        const p = findParticipant(meta?.participants || [], senderCandidates)
        if (p) mentionJid = participantJid(p)
      } catch {}
    }
    await sendReply(sock, jid, msg, `👋 @${bare(mentionJid)} sudah kembali! Status AFK dicabut.`, {
      mentions: [mentionJid],
    })
  }

  // ── AFK: beri tahu kalau ada yang men-tag / me-reply user AFK ──────────────
  if (text || mentionedJid.length || quoted) {
    const targets = [...mentionedJid, ...(quoted?.sender ? [quoted.sender] : [])]
    for (const target of targets) {
      if (afkIds.includes(bare(target))) continue
      const entry = findAfk([target], scope)
      if (!entry) continue
      let mentionJid = entry.mentionJid || target
      if (isGroup) {
        try {
          const meta = await getMeta()
          const p = findParticipant(meta?.participants || [], target)
          if (p) mentionJid = participantJid(p)
        } catch {}
      }
      const until = entry.expiresAt
        ? `\n⏳ Sampai: ${entry.expiresAt - Date.now() > 0 ? `${formatDuration(entry.expiresAt - Date.now())} lagi` : 'sebentar lagi'}`
        : ''
      await sendReply(
        sock,
        jid,
        msg,
        `💤 @${bare(mentionJid)} sedang *AFK*.\n📝 Alasan: ${entry.reason}\n🕒 Sejak: ${formatDuration(Date.now() - entry.since)} lalu${until}`,
        { mentions: [mentionJid] },
      )
      break
    }
  }

  if (!text) return

  const isCommand = Boolean(prefix) && text.startsWith(prefix)

  if (!isCommand) {
    await enforceAntilink(sock, msg, {
      jid,
      text,
      senderCandidates,
      isOwner,
      getMeta,
    }).catch((err) => console.error('[antilink]', err.message))
    return
  }

  const rest = text.slice(prefix.length).trimStart()
  if (!rest) return
  const match = rest.match(/^(\S+)(?:\s+([\s\S]*))?$/)
  if (!match) return

  const name = match[1].toLowerCase()
  const argsText = (match[2] || '').trim()
  const entry = findCommand(store, name)

  if (!entry) {
    const best = findSimilar(name, allCommandNames(store), 2)
    if (best) {
      await sendReply(
        sock,
        jid,
        msg,
        `❓ Perintah *${prefix}${name}* tidak ada.\nMungkin maksud kamu: *${prefix}${best}*`,
      ).catch(() => {})
    }
    return
  }

  const cfg = entry.config
  const args = argsText ? argsText.split(/\s+/) : []

  let senderMember = null
  if (isGroup) {
    try {
      const meta = await getMeta()
      senderMember = findParticipant(meta?.participants || [], senderCandidates)
    } catch {}
  }
  const sender = senderMember ? participantJid(senderMember) : key.participantAlt || senderRaw
  const senderMention = senderMember ? participantJid(senderMember) : key.participantAlt || senderRaw

  const m = {
    sock,
    msg,
    key,
    config,
    db,
    store,
    content,
    jid,
    chat: jid,
    isGroup,
    prefix,
    command: name,
    rawText: text,
    text: argsText,
    args,
    pushName: msg.pushName || '',
    sender,
    senderRaw,
    senderMention,
    senderCandidates,
    afkIds,
    isOwner,
    mentionedJid,
    quoted,
    quotedText,
    getGroupMetadata: getMeta,
    async reply(content, options = {}) {
      return sendReply(sock, jid, msg, content, options)
    },
    async react(emoji) {
      try {
        await sock.sendMessage(jid, { react: { text: emoji, key: msg.key } })
      } catch {}
    },
  }

  // Lengkapi properti gaya plugin lama (body, type, m.download, groupMembers, dll.).
  await enrichMessage(m)

  // ── Cek izin ───────────────────────────────────────────────────────────────
  if (cfg.ownerOnly && !isOwner) {
    await m.reply('⛔ Perintah ini khusus owner bot.')
    return
  }
  if (cfg.groupOnly && !isGroup) {
    await m.reply('⛔ Perintah ini hanya bisa dipakai di grup.')
    return
  }
  if (cfg.privateOnly && isGroup) {
    await m.reply('⛔ Perintah ini hanya bisa dipakai di chat pribadi.')
    return
  }

  let meta = null
  if (isGroup && (cfg.adminOnly || cfg.botAdmin || cfg.groupOnly)) {
    try {
      meta = await getMeta()
    } catch (err) {
      await m.reply(`⚠️ Gagal mengambil data grup: ${err.message || err}`)
      return
    }
  }
  if (cfg.adminOnly) {
    const isAdmin = isOwner || Boolean(senderMember?.admin)
    if (!isAdmin) {
      await m.reply('⛔ Perintah ini khusus admin grup.')
      return
    }
  }
  if (cfg.botAdmin) {
    const botP = findParticipant(meta?.participants || [], botIds(sock))
    if (!botP?.admin) {
      await m.reply('⛔ Bot harus jadi admin grup dulu untuk memakai perintah ini.')
      return
    }
  }

  // ── Cooldown ───────────────────────────────────────────────────────────────
  const cooldown = Number(cfg.cooldown ?? 3)
  const cdKey = `${bare(sender)}:${entry.primary}`
  if (cooldown > 0 && !isOwner) {
    const now = Date.now()
    const until = cooldowns.get(cdKey) || 0
    if (until > now) {
      const seconds = Math.ceil((until - now) / 1000)
      await m.reply(`⏳ Tunggu *${seconds} detik* lagi sebelum memakai *${prefix}${entry.primary}*.`)
      return
    }
    cooldowns.set(cdKey, now + cooldown * 1000)
    if (cooldowns.size > 2000) {
      for (const [k, v] of cooldowns) if (v <= now) cooldowns.delete(k)
    }
  }

  try {
    const result = await entry.run(m, {
      sock,
      config,
      // Plugin lama memakai database dan API-nya sendiri.
      db: entry.legacy ? getLegacyDb() : db,
      store,
      plugins: store,
      msg,
      meta,
    })
    if (result) await sendReply(sock, jid, msg, result)
  } catch (err) {
    cooldowns.delete(cdKey)
    console.error(`[handler] ${prefix}${name}:`, err)
    await m
      .reply(`❌ Gagal menjalankan *${prefix}${name}*.\n${err.message || err}`)
      .catch(() => {})
  }
}
