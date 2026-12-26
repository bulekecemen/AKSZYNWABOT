// Pemeriksaan semua plugin: muat, hitung, dan kelompokkan masalahnya.
// Jalankan: npm run review
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { loadPlugins, disabledPlugins } from '../src/loader.js'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const legacyDir = path.join(root, 'vendor', 'plugins')

function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(p))
    else if (entry.name.endsWith('.js')) out.push(p)
  }
  return out
}

function groupBy(list, keyFn) {
  const map = new Map()
  for (const item of list) {
    const k = keyFn(item)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(item)
  }
  return [...map.entries()].sort((a, b) => b[1].length - a[1].length)
}

const files = walk(legacyDir)
const rel = (f) => path.relative(legacyDir, f)
const store = await loadPlugins(path.join(root, 'plugins'), { legacyDir, stateFile: process.env.PLUGIN_STATE_FILE || 'database/plugins.json' })
const disabled = disabledPlugins(store)
const all = [...store.categories.values()].flat()
const loadedLegacy = all.filter((e) => e.legacy)
const own = all.filter((e) => !e.legacy)

const byFile = new Map()
for (const entry of all) byFile.set(entry.file, entry)

const syntaxErrors = []
for (const f of files) {
  try {
    new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f })
  } catch (err) {
    syntaxErrors.push({ label: rel(f), reason: err.message })
  }
}

console.log('='.repeat(60))
console.log('REVIEW PLUGIN')
console.log('='.repeat(60))
console.log(`Plugin bawaan (baru) : ${own.length} perintah`)
console.log(`File plugin pindahan : ${files.length}`)
console.log(`  termuat            : ${loadedLegacy.length}`)
console.log(`  dilewati           : ${store.report.skipped.length}`)
console.log(`  gagal dimuat       : ${store.report.failed.length}`)
console.log(`  gagal sintaks      : ${syntaxErrors.length}`)
console.log(`Total perintah aktif : ${store.commands.size} (+ ${store.aliases.size} alias)`)
if (disabled.length) {
  console.log(`\n--- DINONAKTIFKAN LEWAT STATUS PLUGIN (${disabled.length}) ---`)
  for (const item of disabled.slice(0, 100)) console.log(`  - ${item.key}`)
  if (disabled.length > 100) console.log(`  ... dan ${disabled.length - 100} file lain`)
}

console.log('\n--- NAMA SAMA DENGAN PLUGIN BAWAAN ---')
for (const [reason, items] of groupBy(store.report.skipped, (x) => x.reason)) {
  console.log(`\n[${reason}] ${items.length}`)
  for (const item of items.slice(0, 200)) console.log(`  - ${item.label}`)
}

console.log('\n--- GAGAL DIMUAT (urut modul yang hilang) ---')
const failed = store.report.failed.map((x) => ({
  label: x.label,
  mod: (x.reason.match(/Cannot find module '([^']+)'/) || [])[1] || x.reason.slice(0, 100),
}))
for (const [mod, items] of groupBy(failed, (x) => x.mod)) {
  console.log(`\n[${mod}] ${items.length}`)
  for (const item of items.slice(0, 30)) console.log(`  - ${item.label}`)
  if (items.length > 30) console.log(`  ... dan ${items.length - 30} file lain`)
}

if (syntaxErrors.length) {
  console.log('\n--- GAGAL SINTAKS ---')
  for (const item of syntaxErrors) console.log(`  - ${item.label}: ${item.reason}`)
}

console.log('\n--- PER KATEGORI (pindahan) ---')
const cats = new Map()
for (const f of files) {
  const cat = rel(f).split(path.sep)[0]
  if (!cats.has(cat)) cats.set(cat, { total: 0, loaded: 0 })
  const bucket = cats.get(cat)
  bucket.total += 1
  if (byFile.has(f) && byFile.get(f).legacy) bucket.loaded += 1
}
for (const [cat, s] of [...cats.entries()].sort()) {
  console.log(`  ${cat.padEnd(12)} ${String(s.loaded).padStart(4)} / ${String(s.total).padStart(4)}`)
}

// Pemeriksaan statis: pola berisiko yang perlu dilihat manusia.
const risky = [
  ['eval', /\beval\s*\(/],
  ['new Function', /new\s+Function\s*\(/],
  ['exec/spawn', /child_process|execSync|spawnSync|\bexec\s*\(/],
  ['hapus file', /unlinkSync|rmSync|rmdirSync|unlink\(/],
  ['ssh/panel', /require\(['"]ssh2['"]\)/],
  ['keluar proses', /process\.exit/],
  ['server lokal', /http\.createServer|express\(/],
]
console.log('\n--- POLA BERISIKO (statis, semua file plugin pindahan) ---')
for (const [label, re] of risky) {
  const hits = files.filter((f) => re.test(fs.readFileSync(f, 'utf8')))
  console.log(`  ${label.padEnd(14)} : ${hits.length} file`)
}

console.log('\n--- PLUGIN YANG TIDAK BISA JALAN TANPA API KEY / LAYANAN LUAR ---')
const externalApi = files.filter((f) => {
  const s = fs.readFileSync(f, 'utf8')
  return /vamxRunner|require\(['"]\.\.\/\.\.\/src\/lib\/vamx['"]\)/.test(s)
})
console.log(`  vamxapi.my.id : ${externalApi.length} file (butuh config.APIkey.vamx)`)
const configKey = files.filter((f) => /config\.APIkey|geminiApiKey|config\.pterodactyl|config\.pakasir|config\.jasaotp/.test(fs.readFileSync(f, 'utf8')))
console.log(`  API key lain  : ${configKey.length} file (lihat vendor/config.js)`)

// Beberapa plugin lama memasang timer saat dimuat; paksa proses berhenti.
process.exit(0)
