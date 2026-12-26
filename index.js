import makeWASocket, { DisconnectReason, useMultiFileAuthState } from '@whiskeysockets/baileys'
import qrcode from 'qrcode-terminal'
import pino from 'pino'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { config } from './src/config.js'
import { initDatabase, flushDatabase } from './src/database.js'
import { loadPlugins, disabledPlugins } from './src/loader.js'
import { handleMessage } from './src/handler.js'
import { handleParticipantsUpdate } from './src/group-events.js'
import { patchSocket } from './src/compat.js'

const require = createRequire(import.meta.url)
const runtimeDb = require('./vendor/src/lib/database.js')

const startedAt = Date.now()
const RECONNECT_DELAY = 3000
const PAIRING_CODE_REFRESH = 45000

function logBanner(store) {
  const own = [...store.categories.values()]
    .flat()
    .filter((entry) => !entry.legacy).length
  const total = [...store.categories.values()].flat().length
  const owner = config.ownerNumbers.length ? config.ownerNumbers.join(', ') : '(belum diatur)'
  console.log('')
  console.log('╭─────────────────────────────────────────')
  console.log(`│  ${config.botName}`)
  console.log('│  Bot WhatsApp berbasis @whiskeysockets/baileys')
  console.log('├─────────────────────────────────────────')
  console.log(`│  Prefix     : ${config.prefix}`)
  const off = disabledPlugins(store).length
  console.log(`│  Plugin     : ${total} perintah (${own} bawaan + ${total - own} pindahan)${off ? `, ${off} nonaktif` : ''}`)
  console.log(`│  Owner      : ${owner}`)
  console.log(`│  Zona waktu : ${config.timeZone}`)
  console.log('╰─────────────────────────────────────────')
  console.log('')
  const failed = store.report?.failed?.length || 0
  const skipped = store.report?.skipped?.length || 0
  if (failed || skipped) {
    console.log(`ℹ️  ${skipped} plugin dilewati, ${failed} gagal dimuat. Jalankan "npm run review" untuk detailnya.\n`)
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason?.message || reason)
})
process.on('uncaughtException', (err) => {
  const ignored = ['ECONNRESET', 'EPIPE', 'ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND', 'write EOF']
  if (ignored.some((code) => err?.code === code || err?.message?.includes(code))) return
  console.error('Uncaught exception:', err?.message || err)
})

function shutdown(signal) {
  console.log(`\nSinyal ${signal} diterima, menyimpan database...`)
  flushDatabase()
  process.exit(0)
}
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

let activeSock = null
let reconnectTimer = null
let pluginStore = null

function cleanupSocket(sock) {
  if (activeSock === sock) activeSock = null
  try {
    sock.ev.removeAllListeners()
  } catch {}
  try {
    sock.end(undefined)
  } catch {}
  try {
    sock.ws?.close?.()
  } catch {}
}

function scheduleReconnect(delay = RECONNECT_DELAY) {
  if (reconnectTimer) return
  console.log(`Menyambung ulang dalam ${Math.round(delay / 1000)} detik...`)
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null
    try {
      await startSocket()
    } catch (err) {
      console.error('Gagal menyambung ulang:', err?.message || err)
      scheduleReconnect(RECONNECT_DELAY)
    }
  }, delay)
}

async function startSocket() {
  if (activeSock) return
  const { state, saveCreds } = await useMultiFileAuthState(config.authDir)

  // autoConnect: false membuat Baileys bisa menyambung ulang sendiri
  // setelah pairing, putus jaringan, atau sesi dipulihkan.
  const sock = makeWASocket({
    auth: state,
    autoConnect: false,
    // Jaga koneksi tetap hidup dan beri waktu lebih longgar saat jaringan lambat.
    keepAliveIntervalMs: 30_000,
    connectTimeoutMs: 60_000,
    defaultQueryTimeoutMs: 60_000,
    retryRequestDelayMs: 2_000,
    // level 'error' menyembunyikan peringatan app-state sync yang berulang dan tidak fatal.
    logger: pino({ level: 'error' }),
  })
  activeSock = sock
  patchSocket(sock)

  let pairingRequestedAt = 0
  let closed = false

  const handleClose = (statusCode, reason) => {
    if (closed) return
    closed = true
    cleanupSocket(sock)
    console.log('Koneksi tertutup:', statusCode, reason)
    if (statusCode === DisconnectReason.loggedOut) {
      console.log(`Sesi keluar atau perangkat dihapus dari HP. Hapus folder "${config.authDir}", lalu jalankan ulang bot untuk pairing lagi.`)
      return
    }
    if (statusCode === DisconnectReason.connectionReplaced) {
      console.log('Sesi ini dipakai di tempat lain (bot lain atau HP lain dengan nomor yang sama).')
      console.log('Tutup bot lain yang memakai nomor ini. Mencoba menyambung lagi dalam 15 detik...')
      scheduleReconnect(15_000)
      return
    }
    // 515 = pairing diterima / sesi perlu dimulai ulang.
    if (statusCode === DisconnectReason.restartRequired) {
      scheduleReconnect(1500)
    } else {
      scheduleReconnect(RECONNECT_DELAY)
    }
  }

  sock.ev.on('creds.update', async () => {
    try {
      await saveCreds()
    } catch (err) {
      console.error('Gagal menyimpan sesi:', err.message)
    }
  })

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr && config.pairingNumber && !state.creds.registered) {
      // Kode pairing hanya berlaku sekitar 1 menit. Minta kode baru
      // saat QR berganti supaya kode di layar tidak kedaluwarsa.
      if (Date.now() - pairingRequestedAt >= PAIRING_CODE_REFRESH) {
        pairingRequestedAt = Date.now()
        try {
          const customCode = /^[A-Za-z0-9]{8}$/.test(config.pairingCode) ? config.pairingCode : undefined
          const code = customCode
            ? await sock.requestPairingCode(config.pairingNumber, customCode)
            : await sock.requestPairingCode(config.pairingNumber)
          console.log(`\nKode pairing: ${code}`)
          console.log('Buka WhatsApp > Perangkat tertaut > Tautkan dengan nomor telepon, lalu masukkan kode tersebut.')
          console.log('Kode berlaku sekitar 1 menit. Masukkan segera, tanpa tanda hubung.\n')
        } catch (err) {
          pairingRequestedAt = 0
          console.error('Gagal meminta kode pairing:', err.message)
        }
      }
    } else if (qr && !config.pairingNumber) {
      console.log('\nScan QR ini lewat WhatsApp > Perangkat tertaut > Tautkan perangkat:\n')
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'open') {
      closed = false
      const name = sock.user?.name || sock.user?.id || 'bot'
      console.log(`✅ Bot terhubung sebagai ${name}`)
      console.log(`⏱  Siap dalam ${Date.now() - startedAt} ms`)
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode
      const reason = lastDisconnect?.error?.message || 'tanpa keterangan'
      handleClose(statusCode, reason)
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const msg of messages) {
      try {
        await handleMessage(sock, msg, pluginStore, config)
      } catch (err) {
        // Error di listener async bisa mematikan proses Node.
        console.error('Gagal memproses pesan:', err?.message || err)
      }
    }
  })

  sock.ev.on('group-participants.update', async (update) => {
    try {
      await handleParticipantsUpdate(sock, update)
    } catch (err) {
      console.error('Gagal memproses update grup:', err?.message || err)
    }
  })

  console.log('Menghubungkan ke WhatsApp...')

  try {
    await sock.connect()
  } catch (err) {
    const statusCode = err?.output?.statusCode
    handleClose(statusCode, err?.message || String(err))
  }
}

async function main() {
  initDatabase(config.databaseFile)
  // Database bawaan plugin pindahan (file JSON di database/main).
  try {
    await runtimeDb.initDatabase(process.env.LEGACY_DB_DIR || './database/main')
  } catch (err) {
    console.error('Gagal menyiapkan database plugin pindahan:', err?.message || err)
  }
  pluginStore = await loadPlugins(fileURLToPath(new URL('./plugins', import.meta.url)), {
    legacyDir: fileURLToPath(new URL('./vendor/plugins', import.meta.url)),
    stateFile: config.pluginStateFile,
  })
  logBanner(pluginStore)

  await startSocket()
}

main().catch((err) => {
  console.error('Fatal error:', err)
  flushDatabase()
  process.exit(1)
})
