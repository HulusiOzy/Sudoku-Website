import { execFile, spawn } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT, 'dist')

const PORT = Number(process.env.PORT ?? 3001)
const HOST = process.env.HOST ?? '127.0.0.1'
const SUDOKU_BIN = process.env.SUDOKU_BIN ?? path.resolve(ROOT, '../Sudoku-Generator/sudoku')
const POOL_LEVEL_CAP = Number(process.env.POOL_LEVEL_CAP ?? 1500)
const POOL_TECH_CAP = Number(process.env.POOL_TECH_CAP ?? 400)
const STREAM_BATCH = Number(process.env.STREAM_BATCH ?? 6000)
const REFILL_INTERVAL_MS = Number(process.env.REFILL_INTERVAL_MS ?? 12 * 60 * 60 * 1000)

const LEVELS = ['easy', 'medium', 'hard']
const WEEK = ['hard', 'easy', 'easy', 'medium', 'medium', 'medium', 'hard']
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const CELLS = Array.from({ length: 81 }, (_, i) => i)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

// Rolling ring buffer with O(1) push (overwriting oldest when full) and O(1) pop
class RingBucket {
  constructor(cap) {
    this.cap = cap
    this.items = []
    this.cursor = 0
  }
  push(item) {
    if (this.items.length < this.cap) {
      this.items.push(item)
    } else {
      this.items[this.cursor] = item
      this.cursor = (this.cursor + 1) % this.cap
    }
  }
  pop() {
    if (!this.items.length) return null
    const idx = Math.floor(Math.random() * this.items.length)
    const item = this.items[idx]
    const last = this.items.pop()
    if (idx < this.items.length) this.items[idx] = last
    if (this.cursor >= this.items.length) this.cursor = 0
    return item
  }
  peekRandom() {
    if (!this.items.length) return null
    return this.items[Math.floor(Math.random() * this.items.length)]
  }
  get size() {
    return this.items.length
  }
}

// Symmetry shuffle (preserves all human techniques & uniqueness while producing a fresh board)
function mix(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function shufflePosition(p) {
  const order = () => mix([0, 1, 2]).flatMap((b) => mix([0, 1, 2]).map((x) => b * 3 + x))
  const R = order()
  const C = order()
  const D = mix(DIGITS)
  const flip = Math.random() < 0.5
  const from = CELLS.map((i) => {
    const r = Math.floor(i / 9)
    const c = i % 9
    return flip ? R[c] * 9 + C[r] : R[r] * 9 + C[c]
  })
  const mapGrid = (t) => (t ? from.map((j) => (t[j] === '.' ? '.' : String(D[Number(t[j]) - 1]))).join('') : '')
  const mapMasks = (m) =>
    Array.isArray(m) && m.length === 81
      ? from.map((j) => {
          let out = 0
          const mask = m[j]
          for (let d = 0; d < 9; d++) if (mask & (1 << d)) out |= 1 << (D[d] - 1)
          return out
        })
      : []
  return {
    ...p,
    puzzle: mapGrid(p.puzzle),
    position: mapGrid(p.position),
    solution: mapGrid(p.solution),
    before: mapMasks(p.before),
    after: mapMasks(p.after),
  }
}

function softenEasy(p) {
  const cells = [...p.puzzle]
  const open = cells.flatMap((c, i) => (c === '.' ? [i] : []))
  const add = Math.min(12, open.length)
  for (let k = 0; k < add; k++) {
    const [i] = open.splice(Math.floor(Math.random() * open.length), 1)
    cells[i] = p.solution[i]
  }
  return { ...p, puzzle: cells.join('') }
}

// Live RAM pools + static seed fallbacks
const liveLevels = {
  easy: new RingBucket(POOL_LEVEL_CAP),
  medium: new RingBucket(POOL_LEVEL_CAP),
  hard: new RingBucket(POOL_LEVEL_CAP),
}
const liveTech = Array.from({ length: 49 }, () => new RingBucket(POOL_TECH_CAP))

const seedLevels = { easy: [], medium: [], hard: [] }
const seedTech = Array.from({ length: 49 }, () => [])
const dailyCache = new Map()

let generatedTotal = 0
let lastBatchMs = 0
let refilling = false
let engineReady = existsSync(SUDOKU_BIN)

function loadSeeds() {
  try {
    const posRaw = JSON.parse(readFileSync(path.join(ROOT, 'src/data/positions.json'), 'utf8'))
    for (const p of posRaw) {
      if (p.id >= 0 && p.id < 49) {
        seedTech[p.id].push(p)
        if (p.id >= 10) seedLevels.hard.push({ puzzle: p.puzzle, solution: p.solution, level: 'hard', id: p.id, name: p.name ?? '' })
      }
    }
  } catch {
    // Optional static fallback
  }
  try {
    const puzRaw = JSON.parse(readFileSync(path.join(ROOT, 'src/data/puzzles.json'), 'utf8'))
    for (const lvl of ['easy', 'medium']) {
      for (const p of puzRaw[lvl] ?? []) {
        seedLevels[lvl].push({ puzzle: p.puzzle, solution: p.solution, level: lvl, id: lvl === 'easy' ? 1 : 4, name: '' })
      }
    }
  } catch {
    // Optional static fallback
  }
}

function hasValidElim(rec) {
  if (rec.id <= 1) return true
  if (!Array.isArray(rec.before) || !Array.isArray(rec.after)) return false
  for (let i = 0; i < 81; i++) {
    if ((rec.before[i] & ~rec.after[i]) !== 0) return true
  }
  return false
}

function refillPool(batchSize = STREAM_BATCH) {
  if (refilling || !engineReady) return
  refilling = true
  const t0 = Date.now()
  let count = 0
  const seenPuzzle = new Set()

  const child = spawn(SUDOKU_BIN, ['--stream', String(batchSize)], { stdio: ['ignore', 'pipe', 'pipe'] })
  const rl = readline.createInterface({ input: child.stdout })

  rl.on('line', (line) => {
    if (!line || line[0] !== '{') return
    try {
      const rec = JSON.parse(line)
      if (!rec.puzzle || !rec.solution) return
      const id = Number(rec.id)
      if (id >= 0 && id < 49 && hasValidElim(rec)) {
        liveTech[id].push({
          id,
          name: rec.name,
          puzzle: rec.puzzle,
          position: rec.position,
          solution: rec.solution,
          before: rec.before,
          after: rec.after,
        })
      }
      if (!seenPuzzle.has(rec.puzzle) && LEVELS.includes(rec.level)) {
        seenPuzzle.add(rec.puzzle)
        liveLevels[rec.level].push({
          puzzle: rec.puzzle,
          solution: rec.solution,
          level: rec.level,
          id: Number(rec.max_tech ?? id),
          name: rec.name,
        })
        count++
        generatedTotal++
      }
    } catch {
      // Ignore malformed line
    }
  })

  child.on('close', () => {
    lastBatchMs = Date.now() - t0
    refilling = false
    console.log(`[sudoku-api] streamed ${count} unique minimal puzzles into RAM pools in ${lastBatchMs} ms (total=${generatedTotal})`)
  })

  child.on('error', (err) => {
    refilling = false
    console.error('[sudoku-api] failed to run Blood engine:', err.message)
  })
}

function maybeTriggerRefill() {
  if (refilling || !engineReady) return
  const low =
    liveLevels.easy.size < Math.floor(POOL_LEVEL_CAP * 0.2) ||
    liveLevels.medium.size < Math.floor(POOL_LEVEL_CAP * 0.2) ||
    liveLevels.hard.size < Math.floor(POOL_LEVEL_CAP * 0.2)
  if (low) refillPool(STREAM_BATCH)
}

function findOnDemand(id, tries = 40000) {
  return new Promise((resolve) => {
    if (!engineReady) return resolve(null)
    execFile(SUDOKU_BIN, ['--find-json', String(id), String(tries)], { maxBuffer: 1024 * 1024 }, (err, stdout) => {
      if (err || !stdout) return resolve(null)
      try {
        const rec = JSON.parse(stdout.trim())
        if (!rec.puzzle || !rec.solution || !hasValidElim(rec)) return resolve(null)
        resolve({
          id: Number(rec.id),
          name: rec.name,
          puzzle: rec.puzzle,
          position: rec.position,
          solution: rec.solution,
          before: rec.before,
          after: rec.after,
        })
      } catch {
        resolve(null)
      }
    })
  })
}

function getDailyFromBlood(dayInt, level) {
  return new Promise((resolve) => {
    if (!engineReady) return resolve(null)
    execFile(SUDOKU_BIN, ['--daily', String(dayInt), level], { maxBuffer: 1024 * 1024 }, (err, stdout) => {
      if (err || !stdout) return resolve(null)
      try {
        const rec = JSON.parse(stdout.trim())
        if (!rec.puzzle || !rec.solution) return resolve(null)
        resolve(rec)
      } catch {
        resolve(null)
      }
    })
  })
}

function solveWithBlood(grid) {
  return new Promise((resolve) => {
    if (!engineReady) return resolve(null)
    execFile(SUDOKU_BIN, ['--solve', grid], { maxBuffer: 1024 * 1024 }, (err, stdout) => {
      if (err || !stdout) return resolve(null)
      resolve(stdout)
    })
  })
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(body)
}

function readBody(req, limit = 16384) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > limit) {
        reject(new Error('Body too large'))
        req.destroy()
      }
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

function serveStatic(req, res, pathname) {
  if (!existsSync(DIST_DIR)) return false
  let rel = pathname === '/' ? '/index.html' : pathname
  const full = path.resolve(DIST_DIR, '.' + rel)
  if (!full.startsWith(DIST_DIR)) return false
  let target = full
  if (!existsSync(target) || statSync(target).isDirectory()) {
    target = path.join(DIST_DIR, 'index.html')
  }
  if (!existsSync(target)) return false
  const ext = path.extname(target)
  res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' })
  res.end(readFileSync(target))
  return true
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  const u = new URL(req.url ?? '/', `http://${HOST}:${PORT}`)

  if (u.pathname === '/api/health' && req.method === 'GET') {
    const techniques = {}
    const availableIds = []
    for (let id = 0; id < 49; id++) {
      const live = liveTech[id].size
      const seed = seedTech[id].length
      if (live > 0) techniques[id] = live
      if (live > 0 || seed > 0) availableIds.push(id)
    }
    return sendJson(res, 200, {
      ok: true,
      engineReady,
      engine: SUDOKU_BIN,
      refilling,
      generatedTotal,
      lastBatchMs,
      levels: {
        easy: liveLevels.easy.size,
        medium: liveLevels.medium.size,
        hard: liveLevels.hard.size,
      },
      techniques,
      availableIds,
    })
  }

  if (u.pathname === '/api/puzzle' && req.method === 'GET') {
    const rawLevel = u.searchParams.get('level') ?? 'easy'
    const level = LEVELS.includes(rawLevel) ? rawLevel : 'easy'
    let item = liveLevels[level].pop()
    let source = 'live'
    if (!item && seedLevels[level].length) {
      item = seedLevels[level][Math.floor(Math.random() * seedLevels[level].length)]
      source = 'seed'
    }
    if (!item) return sendJson(res, 503, { error: 'Pool warming up' })
    maybeTriggerRefill()
    let out = shufflePosition({ ...item, position: '', before: [], after: [] })
    if (level === 'easy') out = softenEasy(out)
    return sendJson(res, 200, {
      puzzle: out.puzzle,
      solution: out.solution,
      level,
      id: out.id,
      name: out.name,
      source,
    })
  }

  if (u.pathname === '/api/pattern' && req.method === 'GET') {
    const idsParam = u.searchParams.get('ids') ?? '0'
    const ids = idsParam
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0 && n < 49)
    if (!ids.length) return sendJson(res, 400, { error: 'Invalid ids' })

    const liveCandidates = ids.filter((id) => liveTech[id].size > 0)
    let board = null
    let source = 'live'

    if (liveCandidates.length) {
      const pickId = liveCandidates[Math.floor(Math.random() * liveCandidates.length)]
      board = liveTech[pickId].pop()
      // Keep last item alive via symmetry shuffle if bucket runs low
      if (liveTech[pickId].size < 5) maybeTriggerRefill()
    } else {
      // Try fast on-demand search for rare techniques, then fall back to seed
      board = await findOnDemand(ids[0], 30000)
      if (board) {
        source = 'on-demand'
      } else {
        const seedPool = ids.flatMap((id) => seedTech[id])
        if (seedPool.length) {
          board = seedPool[Math.floor(Math.random() * seedPool.length)]
          source = 'seed'
        }
      }
    }

    if (!board) return sendJson(res, 404, { error: 'No board available for requested technique(s)' })
    const out = shufflePosition(board)
    return sendJson(res, 200, { ...out, source })
  }

  if (u.pathname === '/api/daily' && req.method === 'GET') {
    const now = new Date()
    const dayParam = u.searchParams.get('day')
    const day = dayParam && /^\d{8}$/.test(dayParam)
      ? Number(dayParam)
      : now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()
    const y = Math.floor(day / 10000)
    const m = Math.floor((day % 10000) / 100) - 1
    const d = day % 100
    const dateObj = new Date(y, m, d)
    const level = WEEK[dateObj.getDay()]
    const date = dateObj.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

    if (dailyCache.has(day)) {
      return sendJson(res, 200, dailyCache.get(day))
    }

    let rec = await getDailyFromBlood(day, level)
    let source = 'live'
    if (!rec) {
      const pool = seedLevels[level]
      rec = pool[day % pool.length]
      source = 'seed'
    }
    let puzzle = rec.puzzle
    if (level === 'easy') {
      // Deterministic easy softening seeded by day
      let s = day | 0
      const rnd = () => {
        s = (s + 0x6d2b79f5) | 0
        let t = Math.imul(s ^ (s >>> 15), 1 | s)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
      const cells = [...puzzle]
      const open = cells.flatMap((c, i) => (c === '.' ? [i] : []))
      for (let k = 0; k < Math.min(12, open.length); k++) {
        const [i] = open.splice(Math.floor(rnd() * open.length), 1)
        cells[i] = rec.solution[i]
      }
      puzzle = cells.join('')
    }

    const payload = { day, level, date, puzzle, solution: rec.solution, id: rec.id ?? 0, name: rec.name ?? '', source }
    dailyCache.set(day, payload)
    if (dailyCache.size > 14) dailyCache.delete(dailyCache.keys().next().value)
    return sendJson(res, 200, payload)
  }

  if (u.pathname === '/api/solve' && req.method === 'POST') {
    try {
      const raw = await readBody(req)
      const { grid } = JSON.parse(raw)
      if (typeof grid !== 'string') return sendJson(res, 400, { error: 'Missing grid string' })
      const out = await solveWithBlood(grid)
      if (!out) return sendJson(res, 503, { error: 'Engine unavailable' })
      return sendJson(res, 200, { raw: out })
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' })
    }
  }

  if (serveStatic(req, res, u.pathname)) return
  sendJson(res, 404, { error: 'Not found' })
})

loadSeeds()
server.listen(PORT, HOST, () => {
  console.log(`[sudoku-api] listening on http://${HOST}:${PORT} (engine=${SUDOKU_BIN}, ready=${engineReady})`)
  if (engineReady) {
    refillPool(STREAM_BATCH)
    setInterval(() => refillPool(STREAM_BATCH), REFILL_INTERVAL_MS).unref()
  }
})
