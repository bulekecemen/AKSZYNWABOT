// Konfigurasi utama bot.
// Edit nilainya di sini, lalu jalankan `npm start`.
// Environment variable (misalnya OWNER_NUMBER) tetap menang atas file ini.
// Pengaturan lanjutan plugin pindahan (API key, aset, panel) ada di vendor/config.js.

const config = {
  bot: {
    name: 'Itsu Lite',
    version: '3.0.0',
  },

  owner: {
    name: 'Owner',                    // nama owner
    number: ['6282343874881'],        // nomor WA owner, bisa diisi lebih dari satu
  },

  session: {
    usePairingCode: true,             // true = kode pairing, false = QR code
    pairingNumber: '6282343874881',   // nomor WA bot (kode negara, tanpa + atau spasi)
    pairingCode: '',                  // opsional: 8 huruf/angka. Kosong = kode acak dari WhatsApp
  },

  command: {
    prefix: '.',
  },

  timeZone: 'Asia/Jakarta',
  authDir: 'auth_info',
  databaseFile: 'database/db.json',
  pluginStateFile: 'database/plugins.json',
}

export default config
