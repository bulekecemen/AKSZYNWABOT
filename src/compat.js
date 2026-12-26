// Lapisan kompatibilitas untuk plugin lama (gaya bot referensi).
// Menambah properti `m` yang dipakai plugin lama dan melengkapi method socket.
import { downloadContentFromMessage, getContentType } from '@whiskeysockets/baileys'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { bare, findParticipant } from './utils.js'

const require = createRequire(import.meta.url)

// Database milik plugin pindahan (vendor/src/lib/database.js).
// Pengguna baru dibuat otomatis, seperti di bot asalnya.
let legacyDb = null
export function getLegacyDb() {
  if (legacyDb) return legacyDb
  try {
    const db = require('../vendor/src/lib/database.js').getDatabase()
    legacyDb = new Proxy(db, {
      get(target, prop) {
        if (prop === 'getUser') {
          return (jid) => target.getUser(jid) || target.setUser(jid) || null
        }
        const value = Reflect.get(target, prop, target)
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
    return legacyDb
  } catch {
    return null
  }
}

const MEDIA_KINDS = {
  imageMessage: 'image',
  videoMessage: 'video',
  audioMessage: 'audio',
  stickerMessage: 'sticker',
  documentMessage: 'document',
}

const DEFAULT_AVATAR = 'https://i.ibb.co/6JbCkq0/avatar-placeholder.png'

// Simpan ID pesan yang dikirim bot sendiri, supaya pantulan pesan bot
// (fromMe) tidak diproses ulang sebagai perintah dan tidak membuat loop.
const sentMessageIds = new Map()
const SENT_ID_TTL = 10 * 60 * 1000

function rememberSentId(id) {
  if (!id) return
  const now = Date.now()
  sentMessageIds.set(String(id), now)
  if (sentMessageIds.size > 500) {
    for (const [key, at] of sentMessageIds) {
      if (now - at > SENT_ID_TTL) sentMessageIds.delete(key)
    }
    while (sentMessageIds.size > 500) {
      sentMessageIds.delete(sentMessageIds.keys().next().value)
    }
  }
}

export function wasSentByBot(id) {
  if (!id) return false
  return sentMessageIds.has(String(id))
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

export async function downloadMedia(content, type) {
  const media = content?.[type]
  const kind = MEDIA_KINDS[type]
  if (!media || !kind) throw new Error('Pesan ini tidak berisi media yang bisa diunduh.')
  const stream = await downloadContentFromMessage(media, kind)
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

function unwrapQuoted(quoted) {
  if (!quoted) return undefined
  if (quoted.key && quoted.message) return quoted
  if (quoted.msg?.key) return quoted.msg
  return undefined
}

export function patchSocket(sock) {
  if (sock.__compatPatched) return sock
  sock.__compatPatched = true

  const nativeSendMessage = typeof sock.sendMessage === 'function' ? sock.sendMessage.bind(sock) : null
  if (nativeSendMessage) {
    sock.sendMessage = async (...args) => {
      const result = await nativeSendMessage(...args)
      rememberSentId(result?.key?.id)
      return result
    }
  }

  sock.sendText = async (jid, text, quoted, options = {}) =>
    sock.sendMessage(
      jid,
      { text: String(text ?? ''), ...options },
      unwrapQuoted(quoted) ? { quoted: unwrapQuoted(quoted) } : undefined,
    )

  sock.reply = async (jid, text, quoted, options = {}) => sock.sendText(jid, text, quoted, options)

  sock.sendMedia = async (jid, media, caption, quoted, options = {}) => {
    const opts = options || {}
    const mimetype = String(opts.mimetype || opts.mime || '')
    const url = typeof media === 'string' && /^https?:\/\//i.test(media) ? media : null
    const ext = url ? url.split('?')[0].split('.').pop().toLowerCase() : ''

    let type = opts.type
    if (type === 'document' || type === 'doc') type = 'document'
    if (!type) {
      if (mimetype.startsWith('image/')) type = 'image'
      else if (mimetype.startsWith('video/')) type = 'video'
      else if (mimetype.startsWith('audio/')) type = 'audio'
      else if (/^(jpe?g|png|webp|gif)$/.test(ext)) type = 'image'
      else if (/^(mp4|mkv|mov|webm)$/.test(ext)) type = 'video'
      else if (/^(mp3|m4a|ogg|opus|wav|aac)$/.test(ext)) type = 'audio'
      else if (ext === 'pdf' || ext === 'zip' || ext === 'doc' || ext === 'docx') type = 'document'
      else type = 'image'
    }

    const payload = {}
    if (url) payload[type] = { url }
    else payload[type] = Buffer.isBuffer(media) ? media : Buffer.from(media)

    if (type === 'document') {
      payload.mimetype = mimetype || 'application/octet-stream'
      payload.fileName = opts.fileName || opts.filename || `file-${Date.now()}${ext ? `.${ext}` : ''}`
      if (caption) payload.caption = caption
    } else if (type === 'audio') {
      payload.mimetype = mimetype || (ext === 'mp3' ? 'audio/mpeg' : 'audio/mp4')
      if (opts.ptt) payload.ptt = true
    } else if (type === 'sticker') {
      // sticker tidak memakai caption
    } else {
      if (mimetype) payload.mimetype = mimetype
      if (caption) payload.caption = caption
    }

    const q = unwrapQuoted(quoted)
    return sock.sendMessage(jid, payload, q ? { quoted: q } : undefined)
  }

  sock.sendImageAsSticker = async (jid, media, quoted, options = {}) => {
    const raw = typeof media === 'string' && /^https?:\/\//i.test(media)
      ? Buffer.from(await (await fetch(media)).arrayBuffer())
      : Buffer.isBuffer(media)
        ? media
        : Buffer.from(media)
    const sharp = (await import('sharp')).default
    const webp = await sharp(raw)
      .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 80 })
      .toBuffer()
    const q = unwrapQuoted(quoted)
    return sock.sendMessage(jid, { sticker: webp }, q ? { quoted: q } : undefined)
  }

  sock.sendVideoAsSticker = async () => {
    throw new Error('Stiker video butuh alat tambahan yang belum terpasang di bot ini.')
  }

  const nativeProfilePictureUrl = typeof sock.profilePictureUrl === 'function'
    ? sock.profilePictureUrl.bind(sock)
    : null
  sock.profilePictureUrl = async (jid, type = 'image') => {
    if (!nativeProfilePictureUrl) return DEFAULT_AVATAR
    try {
      return await nativeProfilePictureUrl(jid, type)
    } catch {
      return DEFAULT_AVATAR
    }
  }

  sock.sendButton = async (jid, payload = {}, quoted) => {
    const text = payload.text || payload.caption || payload.title || payload.body || ''
    const q = unwrapQuoted(quoted)
    return sock.sendMessage(jid, { text }, q ? { quoted: q } : undefined)
  }
  sock.sendListitsuki = sock.sendButton

  // Kirim blok kode (pengganti tombol "copy code" di bot lama).
  sock.sendCodeitsuki = async (jid, code, language = '', quoted, options = {}) => {
    const opts = options || {}
    const header = opts.header ? `${opts.header}\n\n` : ''
    const footer = opts.footer ? `\n\n${opts.footer}` : ''
    const text = `${header}\`\`\`${language || ''}\n${code}\n\`\`\`${footer}`
    const q = unwrapQuoted(quoted)
    return sock.sendMessage(jid, { text }, q ? { quoted: q } : undefined)
  }

  sock.sendCodeBlockitsuki2 = async (jid, code, quoted, options = {}) => {
    const opts = options || {}
    const label = opts.text || opts.title || 'Kode'
    const text = `*${label}*\n\`\`\`${opts.language || ''}\n${code}\n\`\`\``
    const q = unwrapQuoted(quoted)
    return sock.sendMessage(jid, { text }, q ? { quoted: q } : undefined)
  }

  // Kirim tabel sederhana sebagai teks (baris: [judul, isi]).
  sock.sendTableitsuki = async (jid, title, rows = [], quoted, options = {}) => {
    const opts = options || {}
    const lines = (Array.isArray(rows) ? rows : []).map((row) => {
      if (Array.isArray(row)) return `• *${row[0]}* : ${row[1] ?? ''}`
      if (row && typeof row === 'object') return `• *${row.label ?? row.name ?? ''}* : ${row.value ?? ''}`
      return `• ${row}`
    })
    const header = opts.header ? `${opts.header}\n\n` : ''
    const footer = opts.footer ? `\n\n${opts.footer}` : ''
    const text = `${header}*${title || ''}*\n\n${lines.join('\n')}${footer}`
    const q = unwrapQuoted(quoted)
    return sock.sendMessage(jid, { text }, q ? { quoted: q } : undefined)
  }

  sock.sendDocumentRaw = async (jid, buffer, options = {}) => {
    const opts = options || {}
    const payload = {
      document: Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer),
      mimetype: opts.mimetype || 'application/octet-stream',
      fileName: opts.fileName || opts.filename || `file-${Date.now()}`,
    }
    if (opts.caption) payload.caption = opts.caption
    const q = unwrapQuoted(opts.quoted)
    return sock.sendMessage(jid, payload, q ? { quoted: q } : undefined)
  }

  // sock.sendFile(jid, path, namaFile, caption, quoted) gaya bot lama.
  sock.sendFile = async (jid, filePath, fileName, caption, quoted) => {
    const buffer = fs.readFileSync(filePath)
    const name = fileName || path.basename(filePath)
    return sock.sendMedia(jid, buffer, caption, quoted, { fileName: name })
  }

  // Ambil metadata saluran dari link undangan (dipakai savebotch).
  sock.cekIDSaluran = async (url) => {
    const code = String(url).split('/channel/')[1]?.split(/[/?#]/)[0]
    if (!code) throw new Error('Link saluran tidak valid.')
    const meta = await sock.newsletterMetadata('invite', code)
    const id = meta?.id || `\${code}@newsletter`
    return JSON.stringify({ id, name: meta?.name || meta?.thread_metadata?.name?.text || null })
  }

  return sock
}

function enrichQuoted(m) {
  const q = m.quoted
  if (!q) return
  q.message ||= null
  q.type = q.type || getContentType(q.message) || ''
  const media = q.message?.[q.type]
  q.key ||= { id: q.id || '', remoteJid: m.jid, participant: q.sender || '', fromMe: false }
  q.fromMe ??= false
  q.senderNumber = bare(q.sender)
  q.body = q.body ?? extractText(q.message)
  q.text = q.body
  q.isMedia = Boolean(media && MEDIA_KINDS[q.type])
  q.isImage = q.type === 'imageMessage'
  q.isVideo = q.type === 'videoMessage'
  q.isAudio = q.type === 'audioMessage'
  q.isSticker = q.type === 'stickerMessage'
  q.isDocument = q.type === 'documentMessage'
  q.mimetype = media?.mimetype || ''
  q.fileName = media?.fileName || ''
  q.download = async () => downloadMedia(q.message, q.type)
}

// Lengkapi `m` supaya plugin lama bisa berjalan.
export async function enrichMessage(m) {
  const sock = m.sock
  const key = m.key || {}
  const content = m.content || null
  const type = getContentType(content) || ''
  const media = content?.[type]

  m.body = m.rawText || ''
  m.message = content
  m.type = type
  m.id = key.id || ''
  m.messageId = m.id
  m.fromMe = false
  m.isCommand = true
  m.fullArgs = m.text || ''
  m.rawArgs = m.text || ''
  m.raw = m.msg
  m.messageTimestamp = Number(m.msg?.messageTimestamp || key.messageTimestamp || Math.floor(Date.now() / 1000))
  m.mtype = type
  m.mentions = m.mentionedJid || []
  m.mentionedPushName = ''
  m.isBaileys = false
  m.remoteJid = m.jid
  m.from = m.jid
  m.to = m.jid
  m.chatId = m.jid
  m.senderNumber = bare(m.sender)
  m.senderId = m.sender
  m.isPrivate = !m.isGroup
  m.isPrivateChat = m.isPrivate
  m.isGroupChat = m.isGroup
  m.isChannel = false
  m.isNewsletter = false
  m.mimetype = media?.mimetype || ''
  m.fileLength = media?.fileLength || 0
  m.fileName = media?.fileName || ''
  m.ptt = Boolean(media?.ptt)
  m.isGif = Boolean(media?.gifPlayback)
  m.isMedia = Boolean(media && MEDIA_KINDS[type])
  m.isImage = type === 'imageMessage'
  m.isVideo = type === 'videoMessage'
  m.isAudio = type === 'audioMessage'
  m.isSticker = type === 'stickerMessage'
  m.isDocument = type === 'documentMessage'
  m.isContact = type === 'contactMessage' || type === 'contactsArrayMessage'
  m.isLocation = type === 'locationMessage' || type === 'liveLocationMessage'
  m.isPoll = type === 'pollCreationMessage'
  m.isViewOnce = Boolean(media?.viewOnce)
  m.botNumber = bare(sock.user?.id)
  m.botJid = sock.user?.id || ''
  m.botName = sock.user?.name || m.config?.botName || 'Bot'
  m.isPremium = Boolean(m.isOwner)
  m.isPartner = Boolean(m.isOwner)
  m.isBanned = false
  m.isBot = false
  m.download = async () => downloadMedia(content, type)
  m.replyWithMentions = async (text, mentions = []) =>
    m.reply(String(text ?? ''), { mentions: Array.isArray(mentions) ? mentions : [mentions] })
  m.delete = async () => sock.sendMessage(m.jid, { delete: key })
  m.getQuotedObj = () => m.quoted
  m.quotedBody = m.quotedText || m.quoted?.text || ''
  m.quotedSender = m.quoted?.sender || ''
  m.replyDocument = async (buffer, fileName, mimetype, options = {}) => {
    const payload = {
      document: Buffer.isBuffer(buffer) ? buffer : Buffer.from(String(buffer)),
      fileName: fileName || 'file.txt',
      mimetype: mimetype || 'application/octet-stream',
    }
    if (options?.caption) payload.caption = options.caption
    return sock.sendMessage(m.jid, payload, { quoted: m.msg })
  }

  m.groupMetadata = null
  m.groupName = ''
  m.groupDesc = ''
  m.groupMembers = []
  m.groupAdmins = []
  m.isAdmin = false
  m.isBotAdmin = false

  if (m.isGroup) {
    try {
      const meta = await m.getGroupMetadata()
      if (meta) {
        m.groupMetadata = meta
        m.groupName = meta.subject || ''
        m.groupDesc = meta.desc || ''
        m.groupMembers = meta.participants || []
        m.groupAdmins = m.groupMembers
          .filter((p) => p.admin)
          .map((p) => p.phoneNumber || p.jid || p.id || p.lid || '')
          .filter(Boolean)
        const senderP = findParticipant(m.groupMembers, m.senderCandidates || [m.sender])
        const botP = findParticipant(m.groupMembers, [
          sock.user?.id,
          sock.user?.lid,
          sock.user?.phoneNumber,
        ])
        m.isAdmin = Boolean(senderP?.admin)
        m.isBotAdmin = Boolean(botP?.admin)
      }
    } catch {
      // biarkan nilai bawaan
    }
  }

  enrichQuoted(m)
  return m
}
