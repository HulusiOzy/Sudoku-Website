import { dateOf, dayOf, standIn, type Today } from './daily'
import { puzzleFor, type Puzzle } from './puzzles'
import { loadSolver } from './solver'
import { boardsFor, pick, shuffled, type Level, type Position, type Rnd } from './sudoku'
import { listing } from './tournament.svelte'

interface PackManifest {
  generatedAt: string
  /** Boards in each file. Missing from packs made before buckets were split up */
  shard?: number
  availableIds: number[]
  levelCounts: Record<Level, number>
  techCounts: Record<string, number>
}

interface LevelPacks {
  easy: Puzzle[]
  medium: Puzzle[]
  hard: Puzzle[]
}

let manifestPromise: Promise<PackManifest | null> | null = null
/** Files kept as plain text, which takes far less memory than the boards do unpacked */
const packs = new Map<string, Promise<string | null>>()

function softenEasy(p: Puzzle, rnd: Rnd): Puzzle {
  const cells = [...p.puzzle]
  const open = cells.flatMap((c, i) => (c === '.' ? [i] : []))
  const add = Math.min(12, open.length)
  for (let k = 0; k < add; k++) {
    const [i] = open.splice(Math.floor(rnd() * open.length), 1)
    cells[i] = p.solution[i]
  }
  return { puzzle: cells.join(''), solution: p.solution }
}

function loadManifest(): Promise<PackManifest | null> {
  if (!manifestPromise) {
    manifestPromise = fetch('/packs/manifest.json', { cache: 'no-cache', signal: AbortSignal.timeout(6000) })
      .then((r) => (r.ok ? (r.json() as Promise<PackManifest>) : null))
      .catch(() => null)
      .then((res) => { if (!res) manifestPromise = null; return res })
  }
  return manifestPromise
}

/** One file, remembered so it's only fetched once. Null if it can't be had. */
function download(file: string): Promise<string | null> {
  let text = packs.get(file)
  if (!text) {
    text = fetch(`/packs/${file}.json`, { cache: 'no-cache', signal: AbortSignal.timeout(6000) })
      .then((r) => (r.ok ? r.text() : null))
      .catch(() => null)
      .then((res) => { if (!res) packs.delete(file); return res })
    packs.set(file, text)
  }
  return text
}
async function load<T>(file: string): Promise<T | null> {
  const text = await download(file)
  try { return text ? (JSON.parse(text) as T) : null } catch { packs.delete(file); return null }
}

/** Buckets are split into small files. Pick one, and stay with it until the page is reloaded. */
const chosen = new Map<string, string>()
function someFile(name: string, count: number, shard: number) {
  if (!chosen.has(name)) chosen.set(name, `${name}-${Math.floor(Math.random() * Math.ceil(count / shard))}`)
  return chosen.get(name)!
}

/** Fetches the essentials when the site opens: dailies, 1 shard per difficulty, tournaments, and solver.wasm.
    Technique shards are deferred until the player visits Patterns, cutting initial page-load traffic by ~90%. */
export async function warmUp(_ids?: number[]) {
  void loadDays()
  const m = await loadManifest()
  if (!m?.shard) return
  const { shard, levelCounts } = m
  await Promise.all((['easy', 'medium', 'hard'] as Level[]).map((l) => download(someFile(l, levelCounts[l], shard))))
  await Promise.all([listing().catch(() => null), loadSolver().catch(() => null)])
}

let patternsWarmed = false
export async function warmUpPatterns(ids: number[]) {
  if (patternsWarmed) return
  patternsWarmed = true
  const m = await loadManifest()
  if (!m?.shard) return
  const { shard, techCounts } = m
  const queue = ids.filter((id) => techCounts[id])
  const worker = async () => { for (let id; (id = queue.shift()) !== undefined;) await download(someFile(`tech-${id}`, techCounts[id], shard)) }
  await Promise.all([worker(), worker(), worker()])
}

async function levelPool(level: Level): Promise<Puzzle[] | null | undefined> {
  const m = await loadManifest()
  return m?.shard ? load<Puzzle[]>(someFile(level, m.levelCounts[level], m.shard)) : (await load<LevelPacks>('levels'))?.[level]
}
async function techPool(id: number): Promise<(Position | string)[] | null> {
  const m = await loadManifest()
  return load<(Position | string)[]>(m?.shard ? someFile(`tech-${id}`, m.techCounts[id] ?? 0, m.shard) : `tech-${id}`)
}

export async function fetchPuzzle(level: Level): Promise<Puzzle> {
  const pool = await levelPool(level)
  if (pool?.length) {
    const base = pick(pool)
    const s = shuffled({ id: 0, puzzle: base.puzzle, solution: base.solution, position: '', before: [], after: [] })
    const out: Puzzle = { puzzle: s.puzzle, solution: s.solution }
    return level === 'easy' ? softenEasy(out, Math.random) : out
  }
  return puzzleFor(level)
}

export async function fetchPattern(ids: number[]): Promise<Position | null> {
  const manifest = await loadManifest()
  const available = manifest?.availableIds ? ids.filter((id) => manifest.availableIds.includes(id)) : ids
  const remaining = [...(available.length ? available : ids)]
  while (remaining.length) {
    // Weight multi-ID patterns by pack size so rare sub-variants don't repeat constantly.
    const counts = remaining.map((id) => manifest?.techCounts?.[String(id)] ?? 1)
    const total = counts.reduce((a, b) => a + b, 0)
    let r = Math.random() * total, idx = 0
    for (let i = 0; i < counts.length; i++) {
      r -= counts[i]
      if (r <= 0) { idx = i; break }
    }
    const [chosenId] = remaining.splice(idx, 1)
    const pack = await techPool(chosenId)
    if (pack?.length) {
      for (let tries = 0; tries < 4; tries++) {
        const raw = pick(pack)
        if (typeof raw === 'string') {
          const solver = await loadSolver().catch(() => null)
          const built = solver?.snapshot(raw, chosenId)
          if (built) return shuffled(built)
        } else {
          return shuffled(raw)
        }
      }
    }
  }
  const pool = boardsFor(ids)
  return pool.length ? shuffled(pick(pool)) : null
}

type Days = Record<string, Partial<Record<Level, Puzzle>>>
let days: Promise<Days | null> | null = null
/** How far the server's clock is ahead of this one */
let ahead = 0
function loadDays() {
  days ??= fetch('/packs/dailies.json', { cache: 'no-store', signal: AbortSignal.timeout(6000) })
    .then((r) => {
      const at = Date.parse(r.headers.get('date') ?? '')
      if (at) ahead = at - Date.now()
      return r.ok ? (r.json() as Promise<Days>) : null
    })
    .catch(() => null)
    .then((res) => { if (!res) days = null; return res })
  return days
}

/** Today's three, going by the server's clock so a wrong one on the device doesn't matter.
    The file covers weeks ahead, so it's only fetched once. */
export async function fetchToday(): Promise<Today> {
  const today = () => dayOf(new Date(Date.now() + ahead))
  let all = await loadDays()
  if (all && !all[today()]) { days = null; all = await loadDays() }
  const now = new Date(Date.now() + ahead), day = dayOf(now), found = all?.[day] ?? {}
  const one = (l: Level) => found[l] ?? standIn(day, l)
  return { day, date: dateOf(now), puzzles: { easy: one('easy'), medium: one('medium'), hard: one('hard') } }
}

export async function fetchAvailableIds(): Promise<Set<number> | null> {
  const manifest = await loadManifest()
  if (manifest && Array.isArray(manifest.availableIds)) {
    return new Set(manifest.availableIds)
  }
  return null
}
