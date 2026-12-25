import { dateOf, dayOf, standIn, type Today } from './daily'
import { puzzleFor, type Puzzle } from './puzzles'
import { boardsFor, pick, shuffled, type Level, type Position, type Rnd } from './sudoku'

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
const packs = new Map<string, Promise<unknown>>()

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
function load<T>(file: string): Promise<T | null> {
  if (!packs.has(file)) {
    packs.set(file, fetch(`/packs/${file}.json`, { cache: 'no-cache', signal: AbortSignal.timeout(6000) })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((res) => { if (!res) packs.delete(file); return res }))
  }
  return packs.get(file) as Promise<T | null>
}

/** Buckets are split into small files, so pick one of them */
const someFile = (name: string, count: number, shard: number) => `${name}-${Math.floor(Math.random() * Math.ceil(count / shard))}`

async function levelPool(level: Level): Promise<Puzzle[] | null | undefined> {
  const m = await loadManifest()
  return m?.shard ? load<Puzzle[]>(someFile(level, m.levelCounts[level], m.shard)) : (await load<LevelPacks>('levels'))?.[level]
}
async function techPool(id: number): Promise<Position[] | null> {
  const m = await loadManifest()
  return load<Position[]>(m?.shard ? someFile(`tech-${id}`, m.techCounts[id] ?? 0, m.shard) : `tech-${id}`)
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
      return shuffled(pick(pack))
    }
  }
  const pool = boardsFor(ids)
  return pool.length ? shuffled(pick(pool)) : null
}

/** Today's three, going by the server's clock so a wrong one on the device doesn't matter */
export async function fetchToday(): Promise<Today> {
  let now = new Date(), found: Partial<Record<Level, Puzzle>> = {}
  try {
    const res = await fetch('/packs/dailies.json', { cache: 'no-store' })
    now = new Date(res.headers.get('date') ?? Date.now())
    if (res.ok) found = ((await res.json()) as Record<string, typeof found>)[dayOf(now)] ?? {}
  } catch { /* stand-ins below */ }
  const day = dayOf(now), one = (l: Level) => found[l] ?? standIn(day, l)
  return { day, date: dateOf(now), puzzles: { easy: one('easy'), medium: one('medium'), hard: one('hard') } }
}

export async function fetchAvailableIds(): Promise<Set<number> | null> {
  const manifest = await loadManifest()
  if (manifest && Array.isArray(manifest.availableIds)) {
    return new Set(manifest.availableIds)
  }
  return null
}
