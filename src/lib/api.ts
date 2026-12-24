import { today as localToday } from './daily'
import { puzzleFor, type Puzzle } from './puzzles'
import { boardsFor, pick, seeded, shuffled, type Level, type Position, type Rnd } from './sudoku'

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

const WEEK: Level[] = ['hard', 'easy', 'easy', 'medium', 'medium', 'medium', 'hard']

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
  }
  return manifestPromise
}

function loadLevels(): Promise<LevelPacks | null> {
  if (!levelsPromise) {
    levelsPromise = fetch('/packs/levels.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<LevelPacks>) : null))
      .catch(() => null)
  }
  return levelsPromise
}

function loadTech(id: number): Promise<Position[] | null> {
  if (!techPromises.has(id)) {
    techPromises.set(
      id,
      fetch(`/packs/tech-${id}.json`, { cache: 'no-cache' })
        .then((r) => (r.ok ? (r.json() as Promise<Position[]>) : null))
        .catch(() => null),
    )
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
  const candidates = available.length ? available : ids
  const chosenId = pick(candidates)
  if (chosenId !== undefined) {
    const pack = await loadTech(chosenId)
    if (pack?.length) {
      return shuffled(pick(pack))
    }
  }
  const pool = boardsFor(ids)
  return pool.length ? shuffled(pick(pool)) : null
}

export async function fetchDaily(d = new Date()): Promise<DailyPuzzle> {
  const fallback = localToday(d)
  const packs = await loadLevels()
  const day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  const level = WEEK[d.getDay()]
  const date = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const pool = packs?.[level]
  if (pool?.length) {
    const rnd = seeded(day)
    const base = pool[day % pool.length]
    const s = shuffled({ id: 0, puzzle: base.puzzle, solution: base.solution, position: '', before: [], after: [] }, rnd)
    const p: Puzzle = level === 'easy' ? softenEasy({ puzzle: s.puzzle, solution: s.solution }, rnd) : { puzzle: s.puzzle, solution: s.solution }
    return { day, level, date, ...p }
  }
  return fallback
}

export async function fetchAvailableIds(): Promise<Set<number> | null> {
  const manifest = await loadManifest()
  if (manifest && Array.isArray(manifest.availableIds)) {
    return new Set(manifest.availableIds)
  }
  return null
}
