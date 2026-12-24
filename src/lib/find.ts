/** Finds patterns in a board's small numbers, so any correct one counts and can be explained.
    Patterns without a finder here fall back to what the generator says they rule out. */
import { CELLS, DIGITS, PEERS, UNITS, bit, boxOf, candidates, colOf, digitsOf, parse, rowOf, sees, type Position } from './sudoku'

/** A small number in a cell, as "cell-number" */
export type Mark = string
export const mark = (i: number, d: number): Mark => `${i}-${d}`
export const unmark = (m: Mark) => m.split('-').map(Number) as [number, number]

export interface Found {
  /** The small numbers that make the pattern */
  shape: Mark[]
  /** The ones it rules out */
  out: Mark[]
  /** For singles: the number to put in */
  put?: Mark
  text: string[]
  hint: string
}

const BOX = ['top left', 'top middle', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom middle', 'bottom right']
const unitName = (u: number) => (u < 9 ? `row ${u + 1}` : u < 18 ? `column ${u - 8}` : `the ${BOX[u - 18]} box`)
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const cellName = (i: number) => `row ${rowOf(i) + 1}, column ${colOf(i) + 1}`
export const list = (a: (string | number)[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)
const WORD = ['', 'one', 'two', 'three', 'four']
const an = (d: number) => `${d === 8 ? 'an' : 'a'} ${d}`
const whole = (n: number) => (n === 2 ? 'both' : `all ${WORD[n]}`)

function combos<T>(a: T[], n: number, start = 0): T[][] {
  if (!n) return [[]]
  const all: T[][] = []
  for (let i = start; i <= a.length - n; i++) for (const rest of combos(a, n - 1, i + 1)) all.push([a[i], ...rest])
  return all
}
const size = (m: number) => digitsOf(m).length
const marks = (cells: number[], d: number, c: number[]) => cells.filter((i) => c[i] & bit(d)).map((i) => mark(i, d))
const gone = (out: Mark[]) => {
  if (out.length === 1) { const [i, d] = unmark(out[0]); return `the ${d} in ${cellName(i)} is crossed out` }
  const ds = [...new Set(out.map((m) => unmark(m)[1]))].sort()
  return `the other ${list(ds.map((d) => `${d}s`))} are crossed out`
}

function singles(id: number, c: number[]): Found[] {
  if (id === 0) return CELLS.filter((i) => size(c[i]) === 1).map((i) => {
    const d = digitsOf(c[i])[0]
    return { shape: [mark(i, d)], out: [], put: mark(i, d), hint: `Look at row ${rowOf(i) + 1}.`,
      text: [`${cap(cellName(i))} can only be ${an(d)}. Every other number is already in its row, column or box.`] }
  })
  return UNITS.flatMap((u, k) => DIGITS.flatMap((d) => {
    const at = u.filter((i) => c[i] & bit(d))
    return at.length !== 1 ? [] : [{ shape: [mark(at[0], d)], out: [], put: mark(at[0], d), hint: `Look for the ${d} in ${unitName(k)}.`,
      text: [`In ${unitName(k)}, the only place left for ${an(d)} is ${cellName(at[0])}.`] }]
  }))
}

function locked(id: number, c: number[]): Found[] {
  const found: Found[] = []
  for (const d of DIGITS) for (let b = 18; b < 27; b++) for (let l = 0; l < 18; l++) {
    const box = marks(UNITS[b], d, c), line = marks(UNITS[l], d, c), both = box.filter((m) => line.includes(m))
    if (both.length < 2) continue
    const [inside, other, a, z] = id === 2 ? [box, line, b, l] : [line, box, l, b]
    if (inside.length !== both.length || other.length === both.length) continue
    const out = other.filter((m) => !both.includes(m))
    found.push({ shape: both, out, hint: `Look at the ${d}s in ${unitName(a)}.`,
      text: [`In ${unitName(a)}, the only places left for ${an(d)} are in ${unitName(z)}. They’re circled.`, `That uses up the ${d} for ${unitName(z)}, so ${gone(out)}.`] })
  }
  return found
}

function subsets(n: number, hidden: boolean, c: number[]): Found[] {
  const found: Found[] = []
  UNITS.forEach((u, k) => {
    const open = u.filter((i) => c[i])
    if (hidden) {
      const ds = DIGITS.filter((d) => { const k2 = open.filter((i) => c[i] & bit(d)).length; return k2 > 0 && k2 <= n })
      for (const set of combos(ds, n)) {
        const mask = set.reduce((m, d) => m | bit(d), 0), cells = open.filter((i) => c[i] & mask)
        if (cells.length !== n) continue
        const out = cells.flatMap((i) => digitsOf(c[i] & ~mask).map((d) => mark(i, d)))
        if (out.length) found.push({ shape: set.flatMap((d) => marks(cells, d, c)), out, hint: `Look at the ${list(set.map((d) => `${d}s`))} in ${unitName(k)}.`,
          text: [`In ${unitName(k)}, ${list(set)} only fit in ${WORD[n]} cells. They’re circled.`, `Those cells have to hold them, so every other small number in them is crossed out.`] })
      }
      return
    }
    for (const cells of combos(open.filter((i) => size(c[i]) >= 2 && size(c[i]) <= n), n)) {
      const mask = cells.reduce((m, i) => m | c[i], 0)
      if (size(mask) !== n) continue
      const set = digitsOf(mask), shape = cells.flatMap((i) => digitsOf(c[i]).map((d) => mark(i, d)))
      const say = (out: Mark[]): Found => ({ shape, out, hint: `Look at the ${list(set.map((d) => `${d}s`))} in ${unitName(k)}.`,
        text: [`In ${unitName(k)}, ${WORD[n]} cells hold nothing but ${list(set)}. They’re circled.`, `They use up ${whole(n)} numbers between them, so ${gone(out)}.`] })
      const unit = set.flatMap((d) => marks(u.filter((i) => !cells.includes(i)), d, c))
      const all = set.flatMap((d) => marks(CELLS.filter((i) => cells.every((x) => sees(i, x))), d, c))
      if (all.length) found.push(say(all))
      if (unit.length && unit.length !== all.length) found.push(say(unit))
    }
  })
  return found
}

function fish(n: number, c: number[]): Found[] {
  const found: Found[] = []
  for (const d of DIGITS) for (const rows of [true, false]) {
    const at = (l: number, x: number) => (rows ? l * 9 + x : x * 9 + l)
    const places = DIGITS.map((_, l) => DIGITS.map((_, x) => x).filter((x) => c[at(l, x)] & bit(d)))
    const lines = places.flatMap((p, l) => (p.length >= 2 && p.length <= n ? [l] : []))
    for (const base of combos(lines, n)) {
      const cover = [...new Set(base.flatMap((l) => places[l]))].sort()
      if (cover.length !== n) continue
      const out = cover.flatMap((x) => DIGITS.map((_, l) => l).filter((l) => !base.includes(l) && c[at(l, x)] & bit(d)).map((l) => mark(at(l, x), d)))
      if (!out.length) continue
      const [a, b] = rows ? ['row', 'column'] : ['column', 'row']
      found.push({ shape: base.flatMap((l) => places[l].map((x) => mark(at(l, x), d))), out, hint: `It’s made of ${d}s.`,
        text: [`In ${a}s ${list(base.map((l) => l + 1))}, the only places left for ${an(d)} are ${b}s ${list(cover.map((x) => x + 1))}. They’re circled.`,
          `Those ${WORD[n]} ${a}s use up the ${d} in ${whole(n)} ${b}s, so ${gone(out)}.`] })
    }
  }
  return found
}

function wings(id: number, c: number[]): Found[] {
  const found: Found[] = [], pairs = CELLS.filter((i) => size(c[i]) === 2)
  if (id === 12) {
    for (const [a, b] of combos(pairs, 2)) {
      if (c[a] !== c[b] || sees(a, b)) continue
      const [x, y] = digitsOf(c[a])
      for (const [link, off] of [[x, y], [y, x]]) UNITS.forEach((u, k) => {
        const at = u.filter((i) => c[i] & bit(link))
        if (at.length !== 2 || at.includes(a) || at.includes(b)) return
        const [p, q] = sees(at[0], a) && sees(at[1], b) ? at : [at[1], at[0]]
        if (!sees(p, a) || !sees(q, b)) return
        const out = marks(CELLS.filter((i) => sees(i, a) && sees(i, b)), off, c)
        if (out.length) found.push({ shape: [mark(a, link), mark(a, off), mark(b, link), mark(b, off), mark(p, link), mark(q, link)], out, hint: `Look for two cells that are both ${link} or ${off}.`,
          text: [`${cap(cellName(a))} and ${cellName(b)} are both ${link} or ${off}. In ${unitName(k)}, ${an(link)} only fits in two cells, and each of your pair sees one of them.`,
            `One of those two has to be the ${link}, so one of the pair has to be the ${off}. That means ${gone(out)}.`] })
      })
    }
    return found
  }
  for (const h of CELLS.filter((i) => size(c[i]) === (id === 11 ? 2 : 3))) for (const [a, b] of combos(pairs.filter((i) => sees(i, h)), 2)) {
    const z = c[a] & c[b]
    if (c[a] === c[b] || size(z) !== 1) continue
    if (id === 11 ? c[h] !== ((c[a] | c[b]) & ~z) : c[h] !== (c[a] | c[b])) continue
    const d = digitsOf(z)[0], [x] = digitsOf(c[a] & ~z), [y] = digitsOf(c[b] & ~z)
    const out = marks(CELLS.filter((i) => sees(i, a) && sees(i, b) && (id === 11 ? i !== h : sees(i, h))), d, c)
    if (!out.length) continue
    found.push({ shape: [h, a, b].flatMap((i) => digitsOf(c[i]).map((n) => mark(i, n))), out, hint: `The hinge is in ${cellName(h)}.`,
      text: [`The hinge is ${cellName(h)}. If it’s ${an(x)}, ${cellName(a)} is ${an(d)}. If it’s ${an(y)}, ${cellName(b)} is ${an(d)}.${id === 13 ? ` Otherwise the hinge is the ${d} itself.` : ''}`,
        `One of ${id === 11 ? 'those two' : 'the three'} is always ${an(d)}, so ${gone(out)}.`] })
  }
  return found
}

export function find(id: number, c: number[]): Found[] {
  if (id <= 1) return singles(id, c)
  if (id <= 3) return locked(id, c)
  if (id <= 9) return subsets(Math.floor(id / 2), id % 2 === 1, c)
  if (id === 11 || id === 12 || id === 13) return wings(id, c)
  if (id === 18 || id === 20 || id === 21) return fish(id === 18 ? 2 : id - 17, c)
  return []
}

export const same = (a: Mark[], b: Mark[]) => a.length === b.length && a.every((m) => b.includes(m))

/** Every right answer on a board, the one the generator had in mind first. */
export function answers(p: Position): Found[] {
  const out = CELLS.flatMap((i) => digitsOf(p.before[i] & ~p.after[i]).map((d) => mark(i, d)))
  const all = find(p.id, p.before)
  if (p.id <= 1) return all
  const near = (f: Found) => (same(f.out, out) ? 2 : f.out.every((m) => out.includes(m)) ? 1 : 0)
  all.sort((a, b) => near(b) - near(a) || b.out.length - a.out.length)
  if (all.length) return all
  const ds = [...new Set(out.map((m) => unmark(m)[1]))].sort()
  return [{ shape: [], out, text: [], hint: out.length === 1 ? `There’s one small number to cross out, and it’s ${an(ds[0])}.` : `There are ${out.length} small numbers to cross out${ds.length === 1 ? `, ${out.length === 2 ? 'both' : 'all'} ${ds[0]}s` : `: ${list(ds.map((d) => `${d}s`))}`}.` }]
}

/** Which patterns a puzzle needs: singles, then pairs and triples, then anything beyond. */
export function grade(puzzle: string) {
  const g = parse(puzzle)
  let c = candidates(g), level: 'easy' | 'medium' = 'easy'
  while (g.includes(0)) {
    const s = find(0, c)[0] ?? find(1, c)[0]
    if (s) {
      const [i, d] = unmark(s.put!)
      g[i] = d; c[i] = 0
      for (const p of PEERS[i]) c[p] &= ~bit(d)
      continue
    }
    let f: Found | undefined
    for (let id = 2; id <= 9 && !f; id++) f = find(id, c)[0]
    if (!f) return 'hard'
    level = 'medium'
    c = [...c]
    for (const m of f.out) { const [i, d] = unmark(m); c[i] &= ~bit(d) }
  }
  return level
}
