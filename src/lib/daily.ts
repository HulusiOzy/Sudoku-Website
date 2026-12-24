import { patterns } from './patterns'
import { puzzleFor } from './puzzles'
import { boardsFor, pick, seeded, type Level } from './sudoku'

/* The date decides the puzzle, so everyone gets the same one without a server. */
const WEEK: Level[] = ['hard', 'easy', 'easy', 'medium', 'medium', 'medium', 'hard']

export function today(d = new Date()) {
  const day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  const level = WEEK[d.getDay()]
  return { day, level, date: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), ...puzzleFor(level, seeded(day)) }
}

export function patternOfTheDay(d = new Date()) {
  const some = patterns.filter((p) => p.ids[0] > 1 && boardsFor(p.ids).length)
  return pick(some, seeded(d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate()))
}

/** How far this browser has got with today's puzzle */
export interface Saved { day: number; v: number[]; n: number[]; secs: number }
export function load(day: number): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem('daily') ?? 'null') as Saved | null
    return s?.day === day && s.v?.length === 81 && s.n?.length === 81 ? s : null
  } catch { return null }
}
export function save(s: Saved) {
  try { localStorage.setItem('daily', JSON.stringify(s)) } catch { /* no storage, so it just isn't remembered */ }
}
