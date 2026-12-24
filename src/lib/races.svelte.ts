import { LEVELS, type Level } from './sudoku'

/* Pretend races, only here until the server runs real ones. */
export interface Race { level: Level; others: string[]; left: number; seat: number }
const SEATS = 8, WAIT = 300
const names = ['Guest 412', 'Guest 87', 'Guest 1530', 'Guest 266', 'Guest 903', 'Guest 74', 'Guest 618', 'Guest 2045']

export const races = $state<Race[]>(LEVELS.map(({ id }, k) => ({ level: id, others: names.slice(0, [5, 2, 0][k]), left: [134, 271, WAIT][k], seat: -1 })))
export const raceFor = (level: Level) => races.find((r) => r.level === level)!
export const people = (r: Race) => r.others.length + (r.seat < 0 ? 0 : 1)
/** The one that starts next */
export const soonest = () => races.filter(people).sort((a, b) => a.left - b.left)[0] ?? races[0]
export const seats = (r: Race) => {
  const all: (string | null)[] = [...r.others]
  if (r.seat >= 0) all.splice(r.seat, 0, 'You')
  return Array.from({ length: SEATS }, (_, i) => all[i] ?? null)
}
export function join(level: Level) { const r = raceFor(level); if (r.seat < 0) r.seat = r.others.length }
export function leave(level: Level) { raceFor(level).seat = -1 }
/** The race has begun: open an empty one in its place */
export function begin(level: Level) { Object.assign(raceFor(level), { others: [], left: WAIT, seat: -1 }) }

setInterval(() => {
  for (const r of races) {
    if (people(r)) r.left--
    if (people(r) < SEATS && Math.random() < (r.seat < 0 ? 0.02 : 0.08)) r.others.push(names.find((n) => !r.others.includes(n))!)
    if (people(r) < SEATS && r.left > 0) continue
    const mine = r.seat >= 0
    begin(r.level)
    if (mine) location.hash = `#/race/${r.level}/play`
  }
}, 1000)
