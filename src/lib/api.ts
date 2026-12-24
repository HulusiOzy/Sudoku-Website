import { dateOf, dayOf, today as localToday } from './daily'
import { puzzleFor, type Puzzle } from './puzzles'
import { boardsFor, pick, shuffled, type Level, type Position, type Rnd } from './sudoku'

export interface DailyPuzzle extends Puzzle {
  day: number
  level: Level
  date: string
}

interface PackManifest {
  generatedAt: string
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
let levelsPromise: Promise<LevelPacks | null> | null = null
const techPromises = new Map<number, Promise<Position[] | null>>()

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
    manifestPromise = fetch('/packs/manifest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<PackManifest>) : null))
      .catch(() => null)
      .then((res) => { if (!res) manifestPromise = null; return res })
  }
  return manifestPromise
}

function loadLevels(): Promise<LevelPacks | null> {
  if (!levelsPromise) {
    levelsPromise = fetch('/packs/levels.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<LevelPacks>) : null))
      .catch(() => null)
      .then((res) => { if (!res) levelsPromise = null; return res })
  }
  return levelsPromise
}

function loadTech(id: number): Promise<Position[] | null> {
  if (!techPromises.has(id)) {
    const p = fetch(`/packs/tech-${id}.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<Position[]>) : null))
      .catch(() => null)
      .then((res) => { if (!res) techPromises.delete(id); return res })
    techPromises.set(id, p)
  }
  return techPromises.get(id)!
}

export async function fetchPuzzle(level: Level): Promise<Puzzle> {
  const packs = await loadLevels()
  const pool = packs?.[level]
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
    const pack = await loadTech(chosenId)
    if (pack?.length) {
      return shuffled(pick(pack))
    }
  }
  const pool = boardsFor(ids)
  return pool.length ? shuffled(pick(pool)) : null
}

/** Today's puzzle, going by the server's clock so a wrong one on the device doesn't matter */
export async function fetchDaily(): Promise<DailyPuzzle> {
  try {
    const res = await fetch('/packs/daily.json', { cache: 'no-store' })
    const now = new Date(res.headers.get('date') ?? Date.now())
    if (res.ok) {
      const days = (await res.json()) as Record<string, Puzzle & { level: Level }>
      const day = dayOf(now), found = days[day]
      if (found) return { day, date: dateOf(now), level: found.level, puzzle: found.puzzle, solution: found.solution }
    }
    return localToday(now)
  } catch {
    return localToday()
  }
}

export async function fetchAvailableIds(): Promise<Set<number> | null> {
  const manifest = await loadManifest()
  if (manifest && Array.isArray(manifest.availableIds)) {
    return new Set(manifest.availableIds)
  }
  return null
}
