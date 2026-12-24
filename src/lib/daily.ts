import { patterns } from './patterns'
import { puzzleFor } from './puzzles'
import { boardsFor, pick, seeded, type Level } from './sudoku'

/* Days are UTC everywhere. This one is only used when /packs/daily.json can't be loaded. */
const WEEK: Level[] = ['hard', 'easy', 'easy', 'medium', 'medium', 'medium', 'hard']

export const dayOf = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()
export const dateOf = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export function today(d = new Date()) {
  const level = WEEK[d.getUTCDay()], day = dayOf(d)
  return { day, level, date: dateOf(d), ...puzzleFor(level, seeded(day)) }
}

export function patternOfTheDay(d = new Date()) {
  const some = patterns.filter((p) => p.ids[0] > 1 && boardsFor(p.ids).length)
  return pick(some, seeded(d.getUTCFullYear() * 1000 + d.getUTCMonth() * 40 + d.getUTCDate()))
}

/** How far this browser has got with today's puzzle */
export interface Saved { day: number; v: number[]; n: number[]; secs: number }
export function load(day: number, puzzle: string): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem('daily') ?? 'null') as Saved | null
    return s?.day === day && s.v?.length === 81 && s.n?.length === 81
      && [...puzzle].every((c, i) => c === '.' || Number(c) === s.v[i]) ? s : null
  } catch { return null }
}
export function save(s: Saved) {
  try { localStorage.setItem('daily', JSON.stringify(s)) } catch { /* no storage, so it just isn't remembered */ }
}
