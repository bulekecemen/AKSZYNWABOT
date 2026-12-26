import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const DEFAULT_STATE = 'database/plugins.json'

const DEFAULTS = {
  aliases: [],
  description: '',
  usage: '',
  cooldown: 3,
  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,
  adminOnly: false,
  botAdmin: false,
  hidden: false,
}

const toArray = (value) => (Array.isArray(value) ? value : value ? [value] : [])

function normalizeNames(value) {
  return toArray(value)
    .map((n) => String(n).toLowerCase())
    .filter(Boolean)
}

export function pluginKey(file) {
  return path.relative(ROOT, file).split(path.sep).join('/')
}

// Semua bentuk nama yang diterima untuk satu file plugin:
// path lengkap, path tanpa .js, path singkat (category/file), nama file, nama file tanpa .js.
function keyAliases(key) {
  const k = String(key || '').toLowerCase()
  const base = path.posix.basename(k)
  const short = k.replace(/^vendor\/plugins\//, '').replace(/^plugins\//, '')
  return [...new Set([k, k.replace(/\.js$/, ''), short, short.replace(/\.js$/, ''), base, base.replace(/\.js$/, '')])]
}

function readDisabled(file) {
  try {
    const parsed = JSON.parse(fsSync.readFileSync(file, 'utf8'))
    const list = Array.isArray(parsed) ? parsed : parsed?.disabled
    return new Set(
      (list || [])
        .map((item) => String(item).trim().toLowerCase())
        .filter(Boolean),
    )
  } catch (err) {
    if (err?.code !== 'ENOENT') {
      console.error('[loader] Gagal membaca status plugin:', err.message)
    }
    return new Set()
  }
}

function writeDisabled(file, set) {
  try {
    fsSync.mkdirSync(path.dirname(file), { recursive: true })
    const tmp = `${file}.tmp`
    fsSync.writeFileSync(tmp, `${JSON.stringify({ disabled: [...set].sort() }, null, 2)}\n`)
    fsSync.renameSync(tmp, file)
    return true
  } catch (err) {
    console.error('[loader] Gagal menyimpan status plugin:', err.message)
    return false
  }
}

function persist(store) {
  return writeDisabled(store.state.file, store.state.disabled)
}

function matchesDisabled(disabled, key, names = []) {
  if (!disabled.size) return false
  const candidates = [...keyAliases(key), ...names.map((n) => String(n).toLowerCase())]
  return candidates.some((value) => disabled.has(value))
}

// Plugin lama (CommonJS) memakai { config, handler } dengan nama field berbeda.
function legacyToPlugin(mod, category, file) {
  const raw = mod?.config || {}
  const handler = mod?.handler
  if (typeof handler !== 'function') return null
  const names = normalizeNames(raw.name)
  if (!names.length) return null
  const config = {
    name: names.length === 1 ? names[0] : names,
    aliases: toArray(raw.alias ?? raw.aliases).map((a) => String(a).toLowerCase()),
    description: raw.description || '',
    usage: raw.usage || '',
    cooldown: raw.cooldown ?? 3,
    ownerOnly: Boolean(raw.isOwner ?? raw.ownerOnly),
    groupOnly: Boolean(raw.isGroup ?? raw.groupOnly),
    privateOnly: Boolean(raw.isPrivate ?? raw.privateOnly),
    adminOnly: Boolean(raw.isAdmin ?? raw.adminOnly),
    botAdmin: Boolean(raw.isBotAdmin ?? raw.botAdmin),
    hidden: Boolean(raw.hidden),
  }
  return {
    plugin: { config, run: (m, ctx) => handler(m, ctx) },
    enabled: raw.isEnabled !== false,
  }
}

async function importPlugin(fullPath, category, legacy) {
  const mod = await import(pathToFileURL(fullPath).href)
  let plugin = mod.default
  let enabled = true

  if (legacy) {
    const adapted = legacyToPlugin(mod.default || mod, category, fullPath)
    if (!adapted) return { error: 'format tidak dikenali' }
    plugin = adapted.plugin
    enabled = adapted.enabled
  }

  if (!plugin || typeof plugin.run !== 'function' || !plugin.config?.name) {
    return { error: 'format plugin tidak lengkap' }
  }
  const names = normalizeNames(plugin.config.name)
  if (!names.length) return { error: 'format plugin tidak lengkap' }
  return { plugin, names, enabled }
}

function buildConfig(plugin, names, category) {
  return {
    ...DEFAULTS,
    ...plugin.config,
    name: plugin.config.name,
    primary: names[0],
    aliases: toArray(plugin.config.aliases ?? plugin.config.alias).map((a) => String(a).toLowerCase()),
    category,
  }
}

function makeEntry({ plugin, names, cfg, category, file, legacy, enabled = true }) {
  return {
    key: pluginKey(file),
    names,
    primary: names[0],
    config: cfg,
    run: plugin.run,
    file,
    category,
    legacy,
    raw: plugin,
    enabled,
  }
}

function registerEntry(store, entry) {
  for (const name of entry.names) store.commands.set(name, entry)
  const skippedAliases = []
  for (const alias of entry.config.aliases) {
    if (!store.commands.has(alias) && !store.aliases.has(alias)) {
      store.aliases.set(alias, entry.primary)
    } else if (!entry.names.includes(alias)) {
      skippedAliases.push(alias)
    }
  }
  if (!store.categories.has(entry.category)) store.categories.set(entry.category, [])
  const list = store.categories.get(entry.category)
  if (!list.includes(entry)) list.push(entry)
  entry.enabled = true
  return skippedAliases
}

function unregisterEntry(store, entry) {
  for (const name of entry.names) {
    if (store.commands.get(name) === entry) store.commands.delete(name)
  }
  for (const [alias, primary] of [...store.aliases]) {
    if (entry.names.includes(primary) && !store.commands.has(primary)) store.aliases.delete(alias)
  }
  const list = store.categories.get(entry.category)
  if (list) {
    const index = list.indexOf(entry)
    if (index !== -1) list.splice(index, 1)
    if (!list.length) store.categories.delete(entry.category)
  }
  entry.enabled = false
}

async function loadFolder(store, root, legacy) {
  let categories = []
  try {
    const entries = await fs.readdir(root, { withFileTypes: true })
    categories = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
  } catch {
    if (!legacy) console.error(`[loader] Folder plugin tidak ditemukan: ${root}`)
    return
  }

  for (const category of categories) {
    const dir = path.join(root, category)
    const files = (await fs.readdir(dir))
      .filter((file) => file.endsWith('.js') && !file.startsWith('_'))
      .sort()

    for (const file of files) {
      const fullPath = path.join(dir, file)
      const label = `${legacy ? 'lama' : 'baru'}/${category}/${file}`
      const key = pluginKey(fullPath)

      // Plugin yang dinonaktifkan lewat file status tidak diimpor sama sekali.
      if (matchesDisabled(store.state.disabled, key)) {
        const pendingNames = [path.basename(file, '.js').toLowerCase()]
        if (!legacy) for (const n of pendingNames) store.reserved.add(n)
        if (!store.pending.has(key)) {
          store.pending.set(key, {
            key,
            file: fullPath,
            category,
            legacy,
            label,
            names: pendingNames,
          })
        }
        store.report.disabled.push({ label, reason: 'nonaktif' })
        continue
      }

      try {
        const prepared = await importPlugin(fullPath, category, legacy)
        if (prepared.error) {
          store.report.skipped.push({ label, reason: prepared.error })
          continue
        }
        if (!prepared.enabled) {
          store.report.skipped.push({ label, reason: 'nonaktif (isEnabled: false)' })
          continue
        }

        const { plugin, names } = prepared
        // Plugin baru (buatan sendiri) menang jika nama bentrok dengan plugin lama,
        // termasuk saat plugin bawaan sedang dinonaktifkan.
        if (legacy && names.some((n) => store.commands.has(n) || store.reserved.has(n))) {
          store.report.skipped.push({ label, reason: 'nama sama dengan plugin lain' })
          continue
        }
        if (!legacy) for (const n of names) store.reserved.add(n)

        const cfg = buildConfig(plugin, names, category)
        const entry = makeEntry({ plugin, names, cfg, category, file: fullPath, legacy })
        store.all.set(key, entry)

        // File status juga boleh berisi nama perintah (mis. "eval").
        if (matchesDisabled(store.state.disabled, key, names)) {
          entry.enabled = false
          store.report.disabled.push({ label, reason: 'nonaktif' })
          continue
        }

        registerEntry(store, entry)
        store.report.loaded += 1
      } catch (err) {
        const reason = String(err?.message || err)
        store.report.failed.push({ label, reason })
      }
    }
  }
}

// plugins/<kategori>/<file>.js harus punya default export:
// { config: { name, aliases, description, ... }, run: async (m) => ... }
// legacyDir berisi plugin bot lama (CommonJS) yang diadaptasi otomatis.
// stateFile menyimpan daftar plugin yang dinonaktifkan (tanpa menghapus file).
export async function loadPlugins(pluginsDir, options = {}) {
  const stateFile = path.resolve(
    ROOT,
    options.stateFile || process.env.PLUGIN_STATE_FILE || DEFAULT_STATE,
  )
  const store = {
    commands: new Map(),
    aliases: new Map(),
    categories: new Map(),
    all: new Map(),
    pending: new Map(),
    reserved: new Set(),
    state: { file: stateFile, disabled: readDisabled(stateFile) },
    report: { loaded: 0, skipped: [], failed: [], disabled: [] },
  }

  const root = path.resolve(pluginsDir)
  await loadFolder(store, root, false)
  if (options.legacyDir) await loadFolder(store, path.resolve(options.legacyDir), true)
  return store
}

export function findCommand(store, name) {
  const key = String(name || '').toLowerCase()
  if (store.commands.has(key)) return store.commands.get(key)
  const primary = store.aliases.get(key)
  return primary ? store.commands.get(primary) || null : null
}

export function allCommandNames(store) {
  return [...store.commands.keys(), ...store.aliases.keys()]
}

function normalizeQuery(query) {
  return String(query || '')
    .trim()
    .toLowerCase()
    .replace(/^[^\w/.-]+/, '')
}

function matchesEntryQuery(entry, q) {
  if (!entry || !q) return false
  return (
    keyAliases(entry.key).includes(q) ||
    entry.names.includes(q) ||
    (entry.config?.aliases || []).includes(q)
  )
}

function matchesPendingQuery(pending, q) {
  if (!pending || !q) return false
  return keyAliases(pending.key).includes(q) || pending.names.includes(q)
}

// Cari plugin (aktif atau nonaktif yang sudah diimpor) berdasarkan nama/path.
export function findPlugin(store, query) {
  const q = normalizeQuery(query)
  if (!q) return null
  const active = findCommand(store, q)
  if (active) return active
  for (const entry of store.all.values()) {
    if (matchesEntryQuery(entry, q)) return entry
  }
  return null
}

export function disablePlugin(store, query) {
  const q = normalizeQuery(query)
  const entry = findPlugin(store, q)
  if (!entry) {
    const pending = [...store.pending.values()].find((p) => matchesPendingQuery(p, q))
    if (pending) {
      return { ok: false, reason: 'sudah nonaktif', entry: { key: pending.key, primary: pending.names[0] } }
    }
    return { ok: false, reason: 'tidak ditemukan' }
  }
  if (!entry.enabled) return { ok: false, reason: 'sudah nonaktif', entry }
  unregisterEntry(store, entry)
  store.state.disabled.add(entry.key)
  const saved = persist(store)
  return { ok: true, entry, saved }
}

export async function enablePlugin(store, query) {
  const q = normalizeQuery(query)
  const active = findCommand(store, q)
  if (active) return { ok: false, reason: 'sudah aktif', entry: active }

  let entry = null
  for (const item of store.all.values()) {
    if (!item.enabled && matchesEntryQuery(item, q)) {
      entry = item
      break
    }
  }

  let pending = null
  if (!entry) {
    pending = [...store.pending.values()].find((p) => matchesPendingQuery(p, q)) || null
  }
  if (!entry && !pending) {
    const anyActive = findPlugin(store, q)
    if (anyActive) return { ok: false, reason: 'sudah aktif', entry: anyActive }
    return { ok: false, reason: 'tidak ditemukan' }
  }

  if (pending) {
    try {
      const prepared = await importPlugin(pending.file, pending.category, pending.legacy)
      if (prepared.error) return { ok: false, reason: prepared.error }
      if (!prepared.enabled) {
        return { ok: false, reason: 'dimatikan di file plugin (isEnabled: false)' }
      }
      const { plugin, names } = prepared
      const cfg = buildConfig(plugin, names, pending.category)
      entry = makeEntry({
        plugin,
        names,
        cfg,
        category: pending.category,
        file: pending.file,
        legacy: pending.legacy,
      })
    } catch (err) {
      return { ok: false, reason: `gagal dimuat: ${err.message || err}` }
    }
  }

  const conflict = entry.names.find((n) => {
    const owner = store.commands.get(n)
    return owner && owner !== entry
  })
  if (conflict) {
    return { ok: false, reason: `nama perintah "${conflict}" sudah dipakai plugin lain` }
  }

  registerEntry(store, entry)
  store.all.set(entry.key, entry)
  store.pending.delete(entry.key)
  if (pending) store.pending.delete(pending.key)

  const removeValues = new Set([...keyAliases(entry.key), ...entry.names])
  for (const value of removeValues) store.state.disabled.delete(value)
  const saved = persist(store)
  return { ok: true, entry, saved }
}

export function disabledPlugins(store) {
  const list = []
  for (const entry of store.all.values()) {
    if (entry.enabled) continue
    list.push({
      key: entry.key,
      names: entry.names,
      primary: entry.primary,
      category: entry.category,
      legacy: entry.legacy,
      file: entry.file,
    })
  }
  for (const pending of store.pending.values()) {
    if (store.all.has(pending.key)) continue
    list.push({
      key: pending.key,
      names: pending.names,
      primary: pending.names[0],
      category: pending.category,
      legacy: pending.legacy,
      file: pending.file,
    })
  }
  return list.sort((a, b) => a.key.localeCompare(b.key))
}

export function searchPlugins(store, keyword) {
  const q = String(keyword || '').trim().toLowerCase()
  const out = []
  for (const entry of store.all.values()) {
    const hay = [
      entry.key,
      entry.primary,
      ...entry.names,
      ...(entry.config.aliases || []),
      entry.category,
    ]
      .join(' ')
      .toLowerCase()
    if (!q || hay.includes(q)) {
      out.push({
        key: entry.key,
        primary: entry.primary,
        names: entry.names,
        aliases: entry.config.aliases || [],
        category: entry.category,
        legacy: entry.legacy,
        description: entry.config.description || '',
        enabled: entry.enabled,
      })
    }
  }
  for (const pending of store.pending.values()) {
    if (store.all.has(pending.key)) continue
    const hay = [pending.key, ...pending.names, pending.category].join(' ').toLowerCase()
    if (!q || hay.includes(q)) {
      out.push({
        key: pending.key,
        primary: pending.names[0],
        names: pending.names,
        aliases: [],
        category: pending.category,
        legacy: pending.legacy,
        description: '',
        enabled: false,
      })
    }
  }
  return out.sort((a, b) => a.key.localeCompare(b.key))
}
