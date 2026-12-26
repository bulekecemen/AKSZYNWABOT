const digits = (value) => String(value || '').replace(/\D/g, '')

export const config = {
  botName: process.env.BOT_NAME || 'Itsu Lite',
  prefix: process.env.PREFIX || '.',
  ownerNumbers: (process.env.OWNER_NUMBER || '')
    .split(',')
    .map(digits)
    .filter(Boolean),
  authDir: process.env.AUTH_DIR || 'auth_info',
  pairingNumber: digits(process.env.PAIRING_NUMBER),
  timeZone: process.env.TIMEZONE || 'Asia/Jakarta',
  databaseFile: process.env.DATABASE_FILE || 'database/db.json',
  pluginStateFile: process.env.PLUGIN_STATE_FILE || 'database/plugins.json',
}
