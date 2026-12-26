import rootConfig from '../config.js'

// Config root dipakai juga oleh plugin pindahan (dibaca vendor/config.js).
globalThis.__BOT_CONFIG__ = rootConfig

const digits = (value) => String(value || '').replace(/\D/g, '')
const cleanList = (value) =>
  (Array.isArray(value) ? value.join(',') : String(value || ''))
    .split(',')
    .map(digits)
    .filter(Boolean)

const ownerFromConfig = cleanList(rootConfig.owner?.number)
const usePairing = process.env.PAIRING_NUMBER
  ? true
  : rootConfig.session?.usePairingCode !== false
const pairingNumberSource = process.env.PAIRING_NUMBER || rootConfig.session?.pairingNumber || ''
const pairingNumber = usePairing ? digits(pairingNumberSource) : ''
const pairingCode = String(process.env.PAIRING_CODE || rootConfig.session?.pairingCode || '').trim()

// Termux memakai env PREFIX untuk path sistem (/data/data/.../usr). Nilai path diabaikan.
const envPrefix = String(process.env.BOT_PREFIX || process.env.PREFIX || '').trim()
const safeEnvPrefix = envPrefix && !envPrefix.startsWith('/') ? envPrefix : ''

// Teruskan nilai dari config.js ke plugin pindahan yang membaca environment.
if (!process.env.OWNER_NUMBER && ownerFromConfig.length) {
  process.env.OWNER_NUMBER = ownerFromConfig.join(',')
}
if (!process.env.OWNER_NAME && rootConfig.owner?.name) {
  process.env.OWNER_NAME = rootConfig.owner.name
}
if (!process.env.PAIRING_NUMBER && pairingNumber) {
  process.env.PAIRING_NUMBER = pairingNumber
}
if (!process.env.PAIRING_CODE && pairingCode) {
  process.env.PAIRING_CODE = pairingCode
}

export const config = {
  botName: process.env.BOT_NAME || rootConfig.bot?.name || 'AKSZYN',
  ownerName: process.env.OWNER_NAME || rootConfig.owner?.name || 'AKSZYN',
  version: rootConfig.bot?.version || '5.1.0',
  mode: rootConfig.mode || 'public',
  info: rootConfig.info || {},
  assets: rootConfig.assets || {},
  ui: rootConfig.ui || {},
  prefix: safeEnvPrefix || rootConfig.command?.prefix || '.',
  ownerNumbers: cleanList(process.env.OWNER_NUMBER || ownerFromConfig),
  authDir: process.env.AUTH_DIR || rootConfig.authDir || 'auth_info',
  pairingNumber,
  pairingCode,
  timeZone: process.env.TIMEZONE || rootConfig.timeZone || 'Asia/Jakarta',
  databaseFile: process.env.DATABASE_FILE || rootConfig.databaseFile || 'database/db.json',
  pluginStateFile: process.env.PLUGIN_STATE_FILE || rootConfig.pluginStateFile || 'database/plugins.json',
}
