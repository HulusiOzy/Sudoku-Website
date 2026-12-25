import raw from '../data/positions.json'

/** Sample positions exported from the generator. Masks: bit 0 = the number 1. */
export interface Position {
  id: number
  puzzle: string
  /** The board at the moment the pattern is needed, and the small numbers before and after it */
  position: string
  solution: string
  before: number[]
  after: number[]
}
export type Level = 'easy' | 'medium' | 'hard'
export const LEVELS: { id: Level; name: string; says: string }[] = [
  { id: 'easy', name: 'Easy', says: 'Basic patterns: singles, pairs, triples and quads.' },
  { id: 'medium', name: 'Medium', says: 'Bent sets: wings and almost locked sets.' },
  { id: 'hard', name: 'Hard', says: 'Fish, chains and exotic patterns.' },
]
export const levelName = (id: string) => LEVELS.find((l) => l.id === id)?.name ?? ''

export const positions = raw as Position[]
export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
export const CELLS = Array.from({ length: 81 }, (_, i) => i)
export const bit = (d: number) => 1 << (d - 1)
export const digitsOf = (mask: number) => DIGITS.filter((d) => mask & bit(d))
export const parse = (s: string) => [...s].map((c) => (c === '.' ? 0 : Number(c)))
export const count = (s: string) => [...s].filter((c) => c !== '.').length

export const rowOf = (i: number) => Math.floor(i / 9)
export const colOf = (i: number) => i % 9
export const boxOf = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3)
export const sees = (a: number, b: number) => a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b))
export const PEERS = CELLS.map((i) => CELLS.filter((j) => sees(i, j)))
/** 0-8 rows, 9-17 columns, 18-26 boxes */
export const UNITS = [rowOf, colOf, boxOf].flatMap((of) => DIGITS.map((n) => CELLS.filter((i) => of(i) === n - 1)))

export const candidates = (grid: number[]) =>
  grid.map((v, i) => (v ? 0 : DIGITS.filter((d) => !PEERS[i].some((p) => grid[p] === d)).reduce((m, d) => m | bit(d), 0)))

/** A number from 0 up to 1. Hand in a seeded one to get the same board every time. */
export type Rnd = () => number
export function seeded(s: number): Rnd {
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function mix<T>(list: T[], rnd: Rnd) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const pick = <T,>(list: T[], rnd: Rnd = Math.random) => list[Math.floor(rnd() * list.length)]

/** Swapping rows, columns and numbers keeps every pattern but gives a different board. */
export function shuffled(p: Position, rnd: Rnd = Math.random): Position {
  const order = () => mix([0, 1, 2], rnd).flatMap((b) => mix([0, 1, 2], rnd).map((x) => b * 3 + x))
  const R = order(), C = order(), D = mix(DIGITS, rnd), flip = rnd() < 0.5
  const from = CELLS.map((i) => (flip ? R[colOf(i)] * 9 + C[rowOf(i)] : R[rowOf(i)] * 9 + C[colOf(i)]))
  const text = (t: string) => t && from.map((j) => (t[j] === '.' ? '.' : D[Number(t[j]) - 1])).join('')
  const masks = (m: number[]) => (m.length ? from : []).map((j) => digitsOf(m[j]).reduce((all, d) => all | bit(D[d - 1]), 0))
  return { id: p.id, puzzle: text(p.puzzle), position: text(p.position), solution: text(p.solution), before: masks(p.before), after: masks(p.after) }
}

export const boardsFor = (ids: number[]) => positions.filter((p) => ids.includes(p.id))
/** 4:05, or 1:04:05 from an hour up */
export const clock = (s: number) => {
  const two = (n: number) => String(n).padStart(2, '0'), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`
}
