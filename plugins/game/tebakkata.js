import fs from 'node:fs'
import { randInt, formatDuration } from '../../src/utils.js'

let QUESTIONS = []
try {
  const file = new URL('../../data/tebakkata.json', import.meta.url)
  QUESTIONS = JSON.parse(fs.readFileSync(file, 'utf8'))
} catch (err) {
  console.error('[tebakkata] Gagal membaca data soal:', err.message)
}

export const quizSessions = new Map()
const TIMEOUT_MS = 3 * 60 * 1000
const lastIndexByChat = new Map()

export function normalizeAnswer(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

export default {
  config: {
    name: 'tebakkata',
    aliases: ['tekateki', 'quiz', 'kuis'],
    category: 'game',
    description: 'Game tebak kata: jawab dengan .jawab <jawaban>',
    usage: '.tebakkata',
    cooldown: 5,
  },
  async run(m) {
    if (!QUESTIONS.length) return '❌ Data soal belum tersedia.'

    const existing = quizSessions.get(m.jid)
    if (existing && existing.expiresAt > Date.now()) {
      return [
        '🎮 Masih ada soal aktif di chat ini:',
        '',
        `📝 ${existing.question}`,
        '',
        `Jawab dengan *${m.prefix}jawab <jawaban>* (sisa ${formatDuration(existing.expiresAt - Date.now())}).`,
      ].join('\n')
    }

    let index = randInt(0, QUESTIONS.length - 1)
    if (QUESTIONS.length > 1 && index === lastIndexByChat.get(m.jid)) {
      index = (index + 1) % QUESTIONS.length
    }
    lastIndexByChat.set(m.jid, index)

    const question = QUESTIONS[index]
    const session = {
      question: question.soal,
      answer: question.jawaban,
      startedBy: m.sender,
      startedAt: Date.now(),
      expiresAt: Date.now() + TIMEOUT_MS,
      timer: null,
    }
    session.timer = setTimeout(() => {
      if (quizSessions.get(m.jid) === session) quizSessions.delete(m.jid)
    }, TIMEOUT_MS)
    session.timer.unref?.()
    quizSessions.set(m.jid, session)

    return [
      '🎮 *TEBAK KATA*',
      '',
      `📝 Petunjuk: ${question.soal}`,
      '',
      `Jawab dengan *${m.prefix}jawab <jawaban>*`,
      '⏳ Waktu: 3 menit • Hadiah: koin + EXP',
    ].join('\n')
  },
}
