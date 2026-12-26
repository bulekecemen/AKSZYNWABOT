/**
 * @file plugins/sticker/swm.js
 * @description Plugin untuk mengganti packname dan author pada sticker
 */

const config = require('../../config')
const { addExifToWebp, isAnimatedWebp } = require('../../src/lib/exif')

const pluginConfig = {
    name: 'swm',
    alias: ['wm', 'stickerwm', 'stickermark', 'colong'],
    category: 'sticker',
    description: 'Mengganti packname dan author pada sticker',
    usage: '.swm <packname>|<author>',
    example: '.swm BotName|Author',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

async function handler(m, { sock, config: botConfig }) {
    const quoted = m.quoted
    
    if (!quoted) {
        return m.reply(
`⭐ *AKSZYN Sticker WM~!*

Eeeh, stickernya mana?! AKSZYN-chan nggak bisa kerja kalau nggak ada yang di-reply lho! 😤💕

📌 *Cara pakainya gini ya~*
Reply sticker dengan perintah:
> \`${m.prefix}swm Packname|Author\`

💡 *Contohnya~*
> \`${m.prefix}swm AKSZYN|Idol\`
> \`${m.prefix}swm BotKu\` *(Hanya Packname)*
> \`${m.prefix}swm |Author\` *(Hanya Author)*

> *"AKSZYN loves you~!"* 🌸`
        )
    }
    
    const isSticker = quoted.type === 'stickerMessage' || quoted.isSticker
    if (!isSticker) {
        return m.reply(
`💔 *AKSZYN-chan Bingung...*

Itu bukan sticker, tau! AKSZYN-chan mintanya sticker, bukan *${quoted.type?.replace('Message', '') || 'media lain'}* 😢

Coba reply sticker yang beneran ya~ AKSZYN-chan tunggu! 🌸`
        )
    }
    
    const input = m.text?.trim()
    if (!input) {
        return m.reply(
`💔 *Eh, ketinggalan sesuatu~!*

Kamu lupa nulis Packname atau Author-nya lho! AKSZYN-chan nggak bisa nebak sendiri, meskipun AKSZYN-chan pinter~ 😤💕

💡 *Contohnya gini ya~*
> \`${m.prefix}swm AKSZYN|Idol\`

> *"AKSZYN loves you~!"* 🌸`
        )
    }
    
    let packname, author
    let userProvidedAuthor = false

    if (input.includes('|')) {
        const parts = input.split('|')
        packname = parts[0]?.trim() || botConfig.sticker?.packname || botConfig.bot?.name || 'AKSZYN'
        const authorInput = parts[1]?.trim()
        if (authorInput) {
            author = authorInput
            userProvidedAuthor = true
        } else {
            author = botConfig.sticker?.author || botConfig.owner?.name || 'Idol'
        }
    } else {
        packname = input
        author = botConfig.sticker?.author || botConfig.owner?.name || 'Idol'
    }
    
    if (packname.length > 50) {
        return m.reply(
`😤 *Kepanjangan tau, Packname-nya!*

Masa Packname-nya sepanjang itu sih~? AKSZYN-chan aja namanya cuma "AKSZYN" lho! 💕
Maksimal 50 karakter aja ya, oke~? 🌸`
        )
    }
    
    if (userProvidedAuthor && author?.length > 50) {
        return m.reply(
`😤 *Author-nya kepanjangan juga~!*

Itu Author apa novel sih, panjang banget~! 😂💕
Maksimal 50 karakter aja ya, untuk AKSZYN-chan~ 🌸`
        )
    }
    
    m.react('⭐')
    
    try {
        const buffer = await quoted.download()
        
        if (!buffer || buffer.length === 0) {
            m.react('💔')
            return m.reply(
`😢 *Aduh, AKSZYN-chan Gagal...*

Stickernya nggak bisa ke-download~ AKSZYN-chan udah berusaha keras lho! 💔
Coba lagi nanti ya, AKSZYN-chan janji bakal coba lagi! 🌸`
            )
        }

        const meta = { packname, ...(author ? { author } : {}) }

        // Cek apakah stiker ini animated WebP (GIF stiker)
        const animated = quoted.msg?.isAnimated || isAnimatedWebp(buffer)

        if (animated) {
            // ── Stiker GIF / animated: langsung inject EXIF ke buffer WebP ──
            // Tidak di-re-encode, animasinya tetap utuh
            const stickerBuffer = await addExifToWebp(buffer, meta)

            await sock.sendMessage(m.chat, {
                sticker: stickerBuffer,
                isAnimated: true
            }, { quoted: m })
        } else {
            // ── Stiker gambar biasa ──
            await sock.sendImageAsSticker(m.chat, buffer, m, meta)
        }
        
        m.react('⭐')
        m.reply(
`⭐ *Selesai~!*

Ja~n! AKSZYN-chan berhasil ganti Packname & Author-nya! ✨
Keren kan? Ini semua berkat kerja kerasnya AKSZYN-chan lho~ 💕

> *"AKSZYN loves you~!"* 🌸`
        )
        
    } catch (error) {
        console.error('[SWM] Error:', error.message)
        m.react('💔')
        m.reply(
`💔 *AKSZYN-chan Sedih Banget...*

Maaf ya, AKSZYN-chan nggak sengaja~ 😢
> ${error.message}

Jangan marah sama AKSZYN-chan... nanti AKSZYN-chan nangis lho! 🌸`
        )
    }
}

module.exports = {
    config: pluginConfig,
    handler
}