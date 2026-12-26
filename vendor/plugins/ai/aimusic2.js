const { runVamx } = require('../../src/lib/vamxRunner')

const pluginConfig = {
    name: "aimusic2",
    alias: [],
    category: "ai",
    description: "Endpoint AKSZYN - Music (/api/v1/ai/music).",
    usage: ".aimusic2 <action> [locale=... id=... url=...]",
    example: ".aimusic2 contoh",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

const OPTS = {
    method: "GET",
    path: "/api/v1/ai/music",
    defaultKey: "action",
    title: "AKSZYN - Music",
    usage: ".aimusic2 <action> [locale=... id=... url=...]",
    example: ".aimusic2 contoh"
}

async function handler(m, { sock }) {
    return runVamx(m, sock, OPTS)
}

module.exports = {
    config: pluginConfig,
    handler
}
