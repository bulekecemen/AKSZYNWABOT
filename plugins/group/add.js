const STATUS_TEXT = {
  200: '✅ Nomor berhasil ditambahkan ke grup.',
  401: '❌ Nomor ini memblokir bot.',
  403: '❌ Tidak bisa ditambahkan karena pengaturan privasi nomor tersebut.',
  408: '❌ Nomor ini baru saja keluar dari grup. Coba lagi nanti.',
  409: '❌ Nomor ini sudah ada di grup.',
}

export default {
  config: {
    name: 'add',
    aliases: ['tambah', 'invite'],
    category: 'group',
    description: 'Tambahkan nomor ke dalam grup',
    usage: '.add 6281234567890',
    cooldown: 5,
    groupOnly: true,
    adminOnly: true,
    botAdmin: true,
  },
  async run(m) {
    const raw = m.args[0] || m.quotedText || m.text || ''
    const number = raw.replace(/\D/g, '')
    if (!number) {
      return `❌ Tulis nomor yang mau ditambahkan (pakai kode negara).\nContoh: ${m.prefix}add 6281234567890`
    }
    if (number.length < 8 || number.length > 15) {
      return '❌ Nomor tidak valid. Gunakan format internasional tanpa + atau spasi, contoh 6281234567890.'
    }

    const result = await m.sock.groupParticipantsUpdate(m.jid, [`${number}@s.whatsapp.net`], 'add')
    const status = result?.[0]?.status ? String(result[0].status) : '200'
    if (status === '200') {
      return { text: `✅ @${number} berhasil ditambahkan ke grup.`, mentions: [`${number}@s.whatsapp.net`] }
    }
    return STATUS_TEXT[status] || `❌ Gagal menambahkan nomor (kode ${status}).`
  },
}
