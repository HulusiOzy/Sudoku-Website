import { patterns } from './patterns'
import { puzzleFor, type Puzzle } from './puzzles'
import { LEVELS, boardsFor, pick, seeded, type Level } from './sudoku'

/* Days are UTC everywhere, so everyone changes over at the same moment. */
export const dayOf = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()
export const dateOf = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
/** When the next ones come out, on the player's own clock */
export const nextAt = (now = Date.now()) => new Date((Math.floor(now / 864e5) + 1) * 864e5).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export interface Today { day: number; date: string; puzzles: Record<Level, Puzzle> }

/** Only for when the server's list can't be loaded. The date decides them, so they're still the same for everyone. */
export const standIn = (day: number, level: Level) => puzzleFor(level, seeded(day * 10 + LEVELS.findIndex((l) => l.id === level)))

export function patternOfTheDay(d = new Date()) {
  const some = patterns.filter((p) => p.ids[0] > 1 && boardsFor(p.ids).length)
  return pick(some, seeded(d.getUTCFullYear() * 1000 + d.getUTCMonth() * 40 + d.getUTCDate()))
}

/** How far this browser has got with one of today's puzzles */
export interface Saved { day: number; v: number[]; n: number[]; secs: number }
export function load(day: number, level: Level, puzzle: string): Saved | null {
  // 'daily' is from when there was one a day. It only matches the puzzle it came from.
  for (const key of [`daily-${level}`, 'daily']) try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null') as Saved | null
    if (s?.day === day && s.v?.length === 81 && s.n?.length === 81
      && [...puzzle].every((c, i) => c === '.' || Number(c) === s.v[i])) return s
  } catch { /* unreadable, so start fresh */ }
  return null
}
export function save(level: Level, s: Saved) {
  try { localStorage.setItem(`daily-${level}`, JSON.stringify(s)) } catch { /* no storage, so it just isn't remembered */ }
}

export interface Progress { cells: string; secs: number; mine: number; left: number; solved: boolean }
export function progress(t: Today, level: Level): Progress {
  const { puzzle, solution } = t.puzzles[level], s = load(t.day, level, puzzle)
  const cells = s ? s.v.map((v) => v || '.').join('') : puzzle
  const left = [...cells].filter((c) => c === '.').length
  return { cells, secs: s?.secs ?? 0, left, mine: [...puzzle].filter((c) => c === '.').length - left, solved: cells === solution }
}
