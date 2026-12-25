/** Turns the solver's next move into something to look at: which cells matter, and what goes. */
import { answers, cellName, list, mark, unmark, type Found, type Mark } from './find'
import { patterns, type Pattern } from './patterns'
import { picture, type Picture } from './picture'
import type { Solver } from './solver'
import { CELLS, DIGITS, PEERS, UNITS, bit, candidates, colOf, digitsOf, rowOf } from './sudoku'

export interface Move {
  /** 'wrong' is a number the player has to fix first */
  kind: 'put' | 'out' | 'wrong'
  pattern?: Pattern
  found?: Found
  /** Where to look: the cell to fill in, or one that loses a number */
  cell: number
  /** Cells to colour: what makes it work, what it's up against, and where to fill in */
  yellow: number[]
  blue: number[]
  green: number[]
  /** The rows, columns or boxes it happens in */
  tint: number[]
  /** Small numbers to show while the hint is up, and the ones that matter */
  small: Record<number, number>
  key: Mark[]
  out: Mark[]
  /** The drawing, with its lines, circles and extra colours */
  pic?: Picture | null
  put?: { i: number; d: number }
  text: string[]
}

const has = (m: number, d: number) => !!(m & bit(d))
const blank: Pick<Move, 'yellow' | 'blue' | 'green' | 'tint' | 'small' | 'key' | 'out'> = { tint: [], yellow: [], blue: [], green: [], small: {}, key: [], out: [] }
const an = (d: number) => `${d === 8 ? 'an' : 'a'} ${d}`
const uniq = (a: number[]) => [...new Set(a)]

/** Why nothing else fits in a cell: one filled cell for each number that's ruled out */
const blockers = (v: number[], i: number) => DIGITS.flatMap((d) => PEERS[i].filter((p) => v[p] === d).slice(0, 1))

function single(id: number, v: number[], c: number[], i: number, d: number): Pick<Move, 'blue' | 'yellow' | 'tint' | 'text'> {
  const plain = candidates(v)
  const row = `row ${rowOf(i) + 1}`, col = `column ${colOf(i) + 1}`
  if (id === 0) {
    const extra = digitsOf(plain[i] & ~bit(d))
    return { blue: blockers(v, i), yellow: [], tint: PEERS[i], text: [
      extra.length ? `Its row, column and box already have every number except ${list([...extra, d].sort())}. Earlier hints crossed out the ${list(extra)}.` : 'Its row, column and box already have every other number.',
      `So the green cell is ${an(d)}.`] }
  }
  // The easiest group to see it in: a box first, then whatever has the most filled in
  const units = UNITS.map((u, k) => ({ u, k })).filter(({ u }) => u.includes(i) && u.every((x) => x === i || !has(c[x], d)))
  const at = units.sort((a, b) => Number(b.k > 17) - Number(a.k > 17) || b.u.filter((x) => v[x]).length - a.u.filter((x) => v[x]).length)[0]
  const others = at.u.filter((x) => x !== i && !v[x])
  const blue = uniq(others.flatMap((x) => PEERS[x].filter((p) => v[p] === d && !at.u.includes(p)).slice(0, 1)))
  const crossed = others.some((x) => has(plain[x], d))
  const where = at.k > 17 ? 'this box' : at.k > 8 ? col : row
  return { blue, yellow: others, tint: at.u, text: [
    `${where[0].toUpperCase()}${where.slice(1)} still needs ${an(d)}.${blue.length ? ` The blue ${blue.length === 1 ? `${d} blocks` : `${d}s block`} ${crossed ? 'some of ' : ''}the yellow cells.` : ''}${crossed ? ' Earlier hints crossed it out of the rest.' : ''}`,
    `So the ${d} has to go in the green cell.`] }
}

/** `known` is what earlier hints have crossed out. `notes` are the player's small numbers. */
export function nextMove(solve: Solver, v: number[], solution: string, notes: number[], known: Set<Mark>, start: number[]): Move | null {
  const bad = CELLS.find((i) => v[i] && !start[i] && v[i] !== Number(solution[i]))
  if (bad !== undefined) return { ...blank, kind: 'wrong', cell: bad, blue: [bad], text: ['The blue cell is wrong. Rub it out and carry on from there.'] }
  if (!v.includes(0)) return null
  for (let tries = 0; tries < 200; tries++) {
    const before = candidates(v).map((m, i) => digitsOf(m).reduce((x, d) => (known.has(mark(i, d)) ? x : x | bit(d)), 0))
    const step = solve(v, before)
    if (!step) return null
    const pattern = patterns.find((p) => p.ids.includes(step.id))!
    if (step.id <= 1) {
      const i = CELLS.find((x) => before[x] && !step.after[x])!, d = Number(solution[i])
      return { ...blank, kind: 'put', pattern, cell: i, green: [i], put: { i, d }, ...single(step.id, v, before, i, d) }
    }
    const right = answers({ id: step.id, puzzle: '', position: v.map((x) => x || '.').join(''), solution, before, after: step.after })
    // Only one that rules out no more than the solver did, so a hint is never wrong
    const gone = CELLS.flatMap((i) => digitsOf(before[i] & ~step.after[i]).map((d) => mark(i, d)))
    const found = right.find((f) => f.shape.length && f.out.length && f.out.every((m) => Number(solution[unmark(m)[0]]) !== unmark(m)[1]))
    const out = found?.out ?? gone
    const cells = uniq(out.map((m) => unmark(m)[0])), shape = uniq((found?.shape ?? []).map((m) => unmark(m)[0]))
    // Already done in the player's own small numbers, so go on to the next one
    if (out.every((m) => { const [i, d] = unmark(m); return notes[i] && !has(notes[i], d) }) && shape.every((i) => notes[i] && !(before[i] & ~notes[i]))) {
      out.forEach((m) => known.add(m))
      continue
    }
    const pic = picture(step.id, found, before)
    const small = Object.fromEntries([...shape, ...cells, ...(pic ? [...pic.yellow, ...pic.green, ...(pic.pink ?? []), ...(pic.red ?? [])] : [])].filter((i) => before[i]).map((i) => [i, before[i]]))
    const text = pic ? found!.pic?.text ?? pic.text : [`The red ${out.length === 1 ? `${unmark(out[0])[1]} in ${cellName(cells[0])} can’t be right, so it goes` : 'numbers can’t be right, so they go'}.`]
    return { ...blank, kind: 'out', pattern, found, cell: cells[0], yellow: pic?.yellow ?? [], green: pic?.green ?? [], blue: pic?.blue ?? cells, tint: pic?.tint ?? [], pic, small, key: found?.shape ?? [], out, text }
  }
  return null
}
