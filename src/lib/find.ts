/** Finds patterns in a board's small numbers, so any correct one counts and can be explained.
    Patterns without a finder here fall back to what the generator says they rule out. */
import { CELLS, DIGITS, PEERS, UNITS, bit, boxOf, candidates, colOf, digitsOf, parse, rowOf, sees, type Position } from './sudoku'

import { explain } from './explain'
import type { Picture } from './picture'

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
  /** How to draw it, for the harder patterns */
  pic?: Picture
  /** The extra cells that spoil a finned pattern */
  fins?: number[]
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

function singles(id: number, c: number[], naive?: number[]): Found[] {
  if (id === 0) return CELLS.filter((i) => size(c[i]) === 1).map((i) => {
    const d = digitsOf(c[i])[0]
    const direct = !naive || naive[i] === c[i]
    return { shape: [mark(i, d)], out: [], put: mark(i, d), hint: `Look at row ${rowOf(i) + 1}.`,
      text: [direct
        ? `${cap(cellName(i))} can only be ${an(d)}. Every other number is already in its row, column or box.`
        : `${cap(cellName(i))} can only be ${an(d)} once earlier eliminations are taken into account.`] }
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
      const ds = DIGITS.filter((d) => { const k2 = open.filter((i) => c[i] & bit(d)).length; return k2 >= 2 && k2 <= n })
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

function xWingVariants(c: number[]): Found[] {
  const found: Found[] = []
  for (const d of DIGITS) {
    // Skyscraper: two parallel conjugate pairs sharing one perpendicular line; ends eliminate common peers
    for (const rows of [true, false]) {
      const at = (l: number, x: number) => (rows ? l * 9 + x : x * 9 + l)
      const pairs = DIGITS.map((_, l) => DIGITS.map((_, x) => x).filter((x) => c[at(l, x)] & bit(d)))
        .flatMap((p, l) => (p.length === 2 ? [{ l, p }] : []))
      const [a, b] = rows ? ['row', 'column'] : ['column', 'row']
      for (const [u, v] of combos(pairs, 2)) {
        const shared = u.p.filter((x) => v.p.includes(x))
        if (shared.length !== 1) continue
        const s = shared[0]
        const e1 = at(u.l, u.p[0] === s ? u.p[1] : u.p[0])
        const e2 = at(v.l, v.p[0] === s ? v.p[1] : v.p[0])
        const b1 = at(u.l, s), b2 = at(v.l, s)
        const out = marks(CELLS.filter((i) => sees(i, e1) && sees(i, e2)), d, c)
        if (!out.length) continue
        found.push({
          shape: [b1, e1, b2, e2].map((i) => mark(i, d)), out,
          hint: `Look for a Skyscraper of ${d}s in ${a}s ${u.l + 1} and ${v.l + 1}.`,
          text: [`Skyscraper on ${d}s: ${a}s ${u.l + 1} and ${v.l + 1} each have only two places for ${an(d)}, sharing ${b} ${s + 1}.`,
            `At least one of the two roof cells (${cellName(e1)} or ${cellName(e2)}) must be ${an(d)}, so ${gone(out)}.`],
        })
      }
    }
    // 2-String Kite: one row pair + one column pair meeting in the same box; far ends eliminate their crossing cell
    const rowPairs = DIGITS.map((_, r) => DIGITS.map((_, col) => r * 9 + col).filter((i) => c[i] & bit(d))).filter((p) => p.length === 2)
    const colPairs = DIGITS.map((_, col) => DIGITS.map((_, r) => r * 9 + col).filter((i) => c[i] & bit(d))).filter((p) => p.length === 2)
    for (const rp of rowPairs) for (const cp of colPairs) {
      for (let ri = 0; ri < 2; ri++) for (let ci = 0; ci < 2; ci++) {
        const rb = rp[ri], re = rp[1 - ri], cb = cp[ci], ce = cp[1 - ci]
        if (rb === cb || boxOf(rb) !== boxOf(cb) || re === ce) continue
        const out = marks(CELLS.filter((i) => sees(i, re) && sees(i, ce)), d, c)
        if (!out.length) continue
        found.push({
          shape: [re, rb, cb, ce].map((i) => mark(i, d)), out,
          hint: `Look for a 2-String Kite of ${d}s linking row ${rowOf(re) + 1} and column ${colOf(ce) + 1}.`,
          text: [`2-String Kite on ${d}s: row ${rowOf(re) + 1} and column ${colOf(ce) + 1} each have only two places for ${an(d)}, with one end of each inside ${unitName(18 + boxOf(rb))}.`,
            `Since that box can’t hold both, either ${cellName(re)} or ${cellName(ce)} must be ${an(d)}, so ${gone(out)}.`],
        })
      }
    }
  }
  return found
}

function finnedJellyfish(c: number[]): Found[] {
  const found: Found[] = []
  for (const d of DIGITS) for (const rows of [true, false]) {
    const at = (l: number, x: number) => (rows ? l * 9 + x : x * 9 + l)
    const places = DIGITS.map((_, l) => DIGITS.map((_, x) => x).filter((x) => c[at(l, x)] & bit(d)))
    const clean = places.flatMap((p, l) => (p.length >= 2 && p.length <= 4 ? [l] : []))
    const anyLine = places.flatMap((p, l) => (p.length >= 2 && p.length <= 6 ? [l] : []))
    const [a, b] = rows ? ['row', 'column'] : ['column', 'row']
    for (const [l1, l2, l3] of combos(clean, 3)) {
      const u3 = [...new Set([...places[l1], ...places[l2], ...places[l3]])]
      if (u3.length > 4) continue
      for (const l4 of anyLine) {
        if (l4 === l1 || l4 === l2 || l4 === l3) continue
        const finCoords = places[l4].filter((x) => !u3.includes(x))
        let cover: number[] = []
        let finCells: number[] = []
        if (u3.length === 4) {
          if (finCoords.length === 0 || finCoords.length > 2) continue
          cover = [...u3].sort()
          finCells = finCoords.map((x) => at(l4, x))
        } else if (u3.length === 3) {
          // One extra cover line comes from l4, plus 1-2 fins in one box
          for (const extra of finCoords) {
            const rem = finCoords.filter((x) => x !== extra)
            if (rem.length === 0 || rem.length > 2) continue
            const fc = rem.map((x) => at(l4, x))
            if (fc.some((cell) => boxOf(cell) !== boxOf(fc[0]))) continue
            const cov = [...u3, extra].sort()
            const base = [l1, l2, l3, l4].sort()
            const out = cov.flatMap((x) => DIGITS.map((_, l) => l)
              .filter((l) => !base.includes(l) && (c[at(l, x)] & bit(d)) && fc.every((f) => sees(at(l, x), f)))
              .map((l) => mark(at(l, x), d)))
            if (!out.length) continue
            found.push({
              shape: base.flatMap((l) => places[l].map((x) => mark(at(l, x), d))), out,
              hint: `Look for a Finned Jellyfish of ${d}s.`, fins: fc,
              text: [`Finned Jellyfish on ${d}s in ${a}s ${list(base.map((l) => l + 1))} and ${b}s ${list(cov.map((x) => x + 1))}, with ${fc.length === 1 ? 'a fin' : 'fins'} in ${unitName(18 + boxOf(fc[0]))}.`,
                `Either the Jellyfish works or a fin holds the ${d}, so ${gone(out)}.`],
            })
          }
          continue
        } else {
          continue
        }
        if (finCells.some((cell) => boxOf(cell) !== boxOf(finCells[0]))) continue
        const base = [l1, l2, l3, l4].sort()
        const out = cover.flatMap((x) => DIGITS.map((_, l) => l)
          .filter((l) => !base.includes(l) && (c[at(l, x)] & bit(d)) && finCells.every((f) => sees(at(l, x), f)))
          .map((l) => mark(at(l, x), d)))
        if (!out.length) continue
        found.push({
          shape: base.flatMap((l) => places[l].map((x) => mark(at(l, x), d))), out,
          hint: `Look for a Finned Jellyfish of ${d}s.`, fins: finCells,
          text: [`Finned Jellyfish on ${d}s in ${a}s ${list(base.map((l) => l + 1))} and ${b}s ${list(cover.map((x) => x + 1))}, with ${finCells.length === 1 ? 'a fin' : 'fins'} in ${unitName(18 + boxOf(finCells[0]))}.`,
            `Either the Jellyfish works or a fin holds the ${d}, so ${gone(out)}.`],
        })
      }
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

export function find(id: number, c: number[], naive?: number[]): Found[] {
  if (id <= 1) return singles(id, c, naive)
  if (id <= 3) return locked(id, c)
  if (id <= 9) return subsets(Math.floor(id / 2), id % 2 === 1, c)
  if (id === 11 || id === 12 || id === 13) return wings(id, c)
  if (id === 18) return [...fish(2, c), ...xWingVariants(c)]
  if (id === 20) return fish(3, c)
  if (id === 21) return [...fish(4, c), ...finnedJellyfish(c)]
  return []
}

export const same = (a: Mark[], b: Mark[]) => a.length === b.length && a.every((m) => b.includes(m))

function howMany(out: Mark[]) {
  const ds = [...new Set(out.map((m) => unmark(m)[1]))].sort()
  if (out.length === 1) return `There’s one small number to cross out, and it’s ${an(ds[0])}.`
  return `There are ${out.length} small numbers to cross out${ds.length === 1 ? `, ${out.length === 2 ? 'both' : 'all'} ${ds[0]}s` : `: ${list(ds.map((d) => `${d}s`))}`}.`
}

/** Every right answer on a board, the one the generator had in mind first. */
export function answers(p: Position): Found[] {
  const out = CELLS.flatMap((i) => digitsOf(p.before[i] & ~p.after[i]).map((d) => mark(i, d)))
  const naive = p.id <= 1 && p.position ? candidates(parse(p.position)) : undefined
  const all = find(p.id, p.before, naive)
  if (p.id <= 1) {
    if (all.length) return all
    const placed = CELLS.find((i) => p.position[i] === '.' && p.after[i] === 0)
    if (placed !== undefined) {
      const d = Number(p.solution[placed])
      return [{ shape: [mark(placed, d)], out: [], put: mark(placed, d), hint: `Look at row ${rowOf(placed) + 1}.`, text: [`${cap(cellName(placed))} is ${an(d)}.`] }]
    }
    return []
  }
  const near = (f: Found) => (same(f.out, out) ? 2 : f.out.every((m) => out.includes(m)) ? 1 : 0)
  all.sort((a, b) => near(b) - near(a) || b.out.length - a.out.length)
  const fallback: Found | null = out.length ? { shape: [], out, text: [], hint: howMany(out) } : null
  // The harder ones have no finder here, so work back from what the generator says goes
  if (!all.length && fallback) {
    const e = explain(p.id, p.before, parse(p.position), out)
    if (e) {
      const more = out.length - e.out.length
      all.push({ shape: e.shape, out: e.out, text: more && !e.pic.trial ? [...e.pic.text, `${more === 1 ? 'One more goes' : `${more} more go`} in the same sort of way.`] : e.pic.text, hint: howMany(e.out), pic: e.pic })
    }
  }
  if (all.length) {
    // Keep the generator's exact elimination as an accepted answer if no finder matched it directly.
    if (fallback && near(all[0]) < 2) all.push(fallback)
    return all
  }
  return fallback ? [fallback] : []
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
