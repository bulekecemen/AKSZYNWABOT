import { bare, formatRupiah } from '../../src/utils.js'
import { resolveTarget } from '../../src/target.js'

export default {
  config: {
    name: 'transfer',
    aliases: ['tf', 'kirimkoin'],
    category: 'user',
    description: 'Kirim koin ke pengguna lain',
    usage: '.transfer <jumlah> @user',
    cooldown: 5,
  },
  async run(m) {
    const target = await resolveTarget(m)
    if (!target) {
      return `💸 Tag atau reply penerima koin.\nContoh: ${m.prefix}transfer 1000 @user`
    }
    const amountText = m.args.find((arg) => /^\d+$/.test(arg))
    const amount = parseInt(amountText || '', 10)
    if (!amount || amount <= 0) {
      return `❌ Tulis jumlah koinnya.\nContoh: ${m.prefix}transfer 1000 @user`
    }
    if (bare(target.jid) === bare(m.sender)) {
      return '❌ Tidak bisa transfer ke diri sendiri.'
    }

    const senderUser = m.db.getUser(m.sender)
    if ((senderUser.koin || 0) < amount) {
      return `❌ Koin kamu tidak cukup.\n💰 Koinmu: ${formatRupiah(senderUser.koin)}\n💸 Dibutuhkan: ${formatRupiah(amount)}`
    }

    const recipient = m.db.getUser(target.jid)
    senderUser.koin -= amount
    recipient.koin = (recipient.koin || 0) + amount
    m.db.saveDatabase()

    return {
      text: [
        '✅ *TRANSFER BERHASIL*',
        '',
        `💸 Dikirim : ${formatRupiah(amount)}`,
        `👤 Penerima: @${bare(target.jid)}`,
        `💰 Sisa koinmu: ${formatRupiah(senderUser.koin)}`,
      ].join('\n'),
      mentions: [target.jid],
    }
  },
}
