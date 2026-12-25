/** Works out how the harder patterns do it. The solver says which small numbers go; this finds the cells and
    links that prove it. Each proof is built from steps that are true on their own, so it can't be wrong,
    only missing: then there's no drawing. */
import { cellName, list, mark, unmark, type Mark } from './find'
import type { Link, Picture } from './picture'
import { CELLS, DIGITS, PEERS, UNITS, bit, boxOf, colOf, digitsOf, rowOf, sees } from './sudoku'

export interface Proof { pic: Picture; out: Mark[]; shape: Mark[] }
interface Board { c: number[]; v: number[]; out: Mark[] }

const uniq = <T,>(a: T[]) => [...new Set(a)]
const has = (m: number, d: number) => !!(m & bit(d))
const size = (m: number) => digitsOf(m).length
const where = (cells: number[], d: number, c: number[]) => cells.filter((i) => has(c[i], d))
const allSee = (cells: number[], i: number) => cells.every((x) => sees(x, i))
const hit = (a: number[], b: number[]) => a.some((i) => b.includes(i))
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six']
function combos<T>(a: T[], n: number, start = 0): T[][] {
  if (!n) return [[]]
  const all: T[][] = []
  for (let i = start; i <= a.length - n; i++) for (const rest of combos(a, n - 1, i + 1)) all.push([a[i], ...rest])
  return all
}
/** The two closest cells, so lines stay short */
function nearest(a: number[], b: number[]) {
  let best = [a[0], b[0]], far = Infinity
  for (const x of a) for (const y of b) { const l = (rowOf(x) - rowOf(y)) ** 2 + (colOf(x) - colOf(y)) ** 2; if (l < far) { far = l; best = [x, y] } }
  return best
}

function proof(out: Mark[], pic: Partial<Picture> & Pick<Picture, 'text' | 'cells'>, shape: Mark[]): Proof {
  const used = [...(pic.yellow ?? []), ...(pic.green ?? []), ...(pic.pink ?? [])]
  return { out, shape: uniq(shape), pic: { yellow: [], green: [], tint: [], links: [], blue: uniq(out.map((m) => unmark(m)[0])).filter((i) => !used.includes(i)), ...pic } }
}

/* ---------- Almost locked sets: groups with one number too many ---------- */

interface Als { cells: number[]; mask: number; at: number[][] }
function alsOf(c: number[], most: number): Als[] {
  const seen = new Set<string>(), all: Als[] = []
  for (const u of UNITS) {
    const open = u.filter((i) => c[i])
    for (let n = 1; n <= Math.min(most, open.length - 1); n++) for (const cells of combos(open, n)) {
      const mask = cells.reduce((m, i) => m | c[i], 0), key = cells.join()
      if (size(mask) !== n + 1 || seen.has(key)) continue
      seen.add(key)
      all.push({ cells, mask, at: [[], ...DIGITS.map((d) => where(cells, d, c))] })
    }
  }
  return all
}
const restricted = (a: Als, b: Als, x: number) => !!a.at[x].length && !!b.at[x].length && a.at[x].every((i) => allSee(b.at[x], i))

function teams({ c, out }: Board, most: number): Proof | null {
  const all = alsOf(c, most).sort((a, b) => a.cells.length - b.cells.length)
  let best: Proof | null = null
  const [t, z] = unmark(out[0])
  const near = all.filter((a) => a.at[z].length && !a.cells.includes(t) && allSee(a.at[z], t))
  const covers = (sets: Als[]) => out.filter((m) => { const [i, d] = unmark(m); return d === z && !sets.some((s) => s.cells.includes(i)) && sets.every((s) => allSee(s.at[z], i)) })
  const join = (a: Als, b: Als, x: number): Link => { const [p, q] = nearest(a.at[x], b.at[x]); return { a: mark(p, x), b: mark(q, x), solid: false } }
  const say = (o: Mark[]) => (o.length === 1 ? 'The red one shares' : 'The red ones share')
  for (const [a, b] of combos(near, 2)) {
    if (hit(a.cells, b.cells)) continue
    const x = digitsOf(a.mask & b.mask).find((d) => d !== z && restricted(a, b, d))
    if (!x) continue
    const o = covers([a, b])
    if (best && o.length <= best.out.length) continue
    best = proof(o, { yellow: a.cells, green: b.cells, links: [join(a, b, x)], cells: 'There are two teams, a yellow one and a green one. Each has one number too many.',
      lines: `Only one team can have the ${x}. The other one has to use everything it has left.`,
      text: [`Only one team can have the ${x}. The other has just enough numbers left, so it has to use its ${z}.`, `So one team always has the ${z}. ${say(o)} a row, column or box with every ${z} in both teams.`] },
    [a, b].flatMap((s) => s.at[z].map((i) => mark(i, z))))
    if (best.out.length === out.length) return best
  }
  if (best) return best
  // Two shared numbers that only one team can have: both teams are full, so everything in them is used
  for (const [a, b] of combos(all.filter((s) => !s.cells.includes(t)), 2)) {
    if (hit(a.cells, b.cells) || size(a.mask & b.mask) < 2) continue
    const xs = digitsOf(a.mask & b.mask).filter((d) => restricted(a, b, d))
    if (xs.length < 2) continue
    const gone = (m: Mark) => { const [i, d] = unmark(m)
      if (a.cells.includes(i) || b.cells.includes(i)) return false
      return xs.includes(d) ? allSee([...a.at[d], ...b.at[d]], i) : [a, b].some((s) => s.at[d].length > 0 && allSee(s.at[d], i)) }
    if (!gone(out[0])) continue
    const o = out.filter(gone)
    return proof(o, { yellow: a.cells, green: b.cells, links: xs.slice(0, 2).map((x) => join(a, b, x)), cells: 'There are two teams, a yellow one and a green one. Each has one number too many.',
      lines: `Only one team can have the ${xs[0]}, and only one can have the ${xs[1]}. So each team gets one of them.`,
      text: [`The teams share ${xs[0]} and ${xs[1]}, and each number can only go to one team. So each team gets one.`, 'That makes both teams full, so they use every number they have. The red ones clash with that.'] },
    o.flatMap((m) => { const d = unmark(m)[1]; return [a, b].flatMap((s) => s.at[d].map((i) => mark(i, d))) }))
  }
  // Three teams in a row
  for (const [a, b] of combos(near, 2)) {
    for (const m of all) {
      const xs = digitsOf(m.mask & a.mask).filter((d) => d !== z && !hit(a.cells, m.cells) && restricted(a, m, d))
      if (!xs.length || hit(b.cells, m.cells)) continue
      const ys = digitsOf(m.mask & b.mask).filter((d) => d !== z && restricted(b, m, d))
      const x = xs.find((q) => ys.some((y) => y !== q)), y = ys.find((q) => q !== x)
      if (!x || !y) continue
      const o = covers([a, b])
      return proof(o, { yellow: a.cells, green: b.cells.filter((i) => !a.cells.includes(i)), pink: m.cells, links: [join(a, m, x), join(m, b, y)],
        cells: 'There are three teams: yellow, pink and green. Each has one number too many.', lines: `Yellow and pink can’t both have the ${x}. Pink and green can’t both have the ${y}.`,
        text: [`Pink can only lose one number, so it keeps the ${x} or the ${y}. That takes it from yellow or from green, and that team then has to use its ${z}.`, `So yellow or green always has the ${z}. ${say(o)} a row, column or box with every ${z} in both.`] },
      [a, b].flatMap((s) => s.at[z].map((i) => mark(i, z))))
    }
  }
  return null
}

function blossom({ c, out }: Board): Proof | null {
  const all = alsOf(c, 3), [t, z] = unmark(out[0])
  const near = all.filter((a) => a.at[z].length && !a.cells.includes(t) && allSee(a.at[z], t))
  let best: { stem: number; petals: Als[]; n: number } | null = null
  for (const stem of CELLS) {
    if (!c[stem] || has(c[stem], z) || stem === t || size(c[stem]) > 4) continue
    const petals = digitsOf(c[stem]).map((x) => near.filter((a) => a.at[x].length && !a.cells.includes(stem) && allSee(a.at[x], stem)).sort((a, b) => a.cells.length - b.cells.length)[0])
    if (petals.some((p) => !p)) continue
    const n = petals.reduce((k, p) => k + p.cells.length, 0)
    if (!best || n < best.n) best = { stem, petals, n }
  }
  if (!best) return null
  const { stem, petals } = best, ds = digitsOf(c[stem])
  const o = out.filter((m) => { const [i, d] = unmark(m); return d === z && i !== stem && petals.every((p) => !p.cells.includes(i) && allSee(p.at[z], i)) })
  const leaf = uniq(petals.flatMap((p) => p.cells))
  return proof(o, { yellow: [stem], green: petals[0].cells, pink: leaf.filter((i) => !petals[0].cells.includes(i)),
    links: petals.map((p, k) => { const [, q] = nearest([stem], p.at[ds[k]]); return { a: mark(stem, ds[k]), b: mark(q, ds[k]), solid: false } }),
    cells: 'The yellow cell is the stem. The others are its petals.', lines: 'Each line joins one of the stem’s numbers to the petal that loses it.',
    text: [`Whatever the yellow cell is, one petal loses that number. Then it has just enough left, so it has to use its ${z}.`, `So there’s always a ${z} in a petal, and the red ${o.length === 1 ? 'one clashes' : 'ones clash'} with all of them.`] },
  petals.flatMap((p) => p.at[z].map((i) => mark(i, z))))
}

/* ---------- Cells that have to use every number they have ---------- */

/** As many numbers as cells, where each number can only be used once. One number (`z`) may be let off. */
function full(cells: number[], c: number[], out: Mark[], spare: boolean) {
  const ds = digitsOf(cells.reduce((m, i) => m | c[i], 0))
  if (ds.length !== cells.length) return null
  const loose = ds.filter((d) => { const at = where(cells, d, c); return at.some((a) => at.some((b) => a !== b && !sees(a, b))) })
  if (loose.length > (spare ? 1 : 0)) return null
  const good = loose.length ? loose : ds
  const o = out.filter((m) => { const [i, d] = unmark(m); return good.includes(d) && !cells.includes(i) && allSee(where(cells, d, c), i) })
  return o.length ? { o, z: loose[0], ds } : null
}

function wxyz({ c, out }: Board): Proof | null {
  let best: { cells: number[]; f: NonNullable<ReturnType<typeof full>> } | null = null
  for (const p of CELLS) {
    if (!c[p] || size(c[p]) > 4) continue
    const near = PEERS[p].filter((i) => c[i] && size(c[i] | c[p]) <= 4)
    for (const rest of combos(near, 3)) {
      const cells = [p, ...rest]
      if (size(cells.reduce((m, i) => m | c[i], 0)) !== 4) continue
      const f = full(cells, c, out, true)
      if (f && f.o.length > (best?.f.o.length ?? 0)) best = { cells, f }
    }
    if (best?.f.o.length === out.length) break
  }
  if (!best) return null
  const { cells, f: { o, z, ds } } = best
  if (!z) return proof(o, { yellow: cells, cells: `The four yellow cells only have ${list(ds)} between them.`,
    text: [`Four cells and four numbers, and none of them can be used twice. So all of ${list(ds)} get used.`, 'The red numbers would take one of them away.'] },
  o.flatMap((m) => { const d = unmark(m)[1]; return where(cells, d, c).map((i) => mark(i, d)) }))
  const green = where(cells, z, c)
  return proof(o, { yellow: cells.filter((i) => !green.includes(i)), green, cells: `These four cells only have ${list(ds)} between them.`,
    text: [`${list(ds.filter((d) => d !== z))} can each be used once at most. That’s three numbers for four cells, so there has to be a ${z} too.`, `So one of the green cells is always ${z}, and the red ${o.length === 1 ? 'one clashes' : 'ones clash'} with all of them.`] },
  green.map((i) => mark(i, z)))
}

function twinned({ c, out }: Board): Proof | null {
  let best: { cells: number[]; f: NonNullable<ReturnType<typeof full>> } | null = null
  for (const [n, m] of [[2, 3], [3, 2]]) for (const rs of combos(DIGITS.map((d) => d - 1), n)) for (const cs of combos(DIGITS.map((d) => d - 1), m)) {
    const cells = rs.flatMap((r) => cs.map((k) => r * 9 + k))
    if (cells.some((i) => !c[i])) continue
    const f = full(cells, c, out, true)
    if (f && f.o.length > (best?.f.o.length ?? 0)) best = { cells, f }
  }
  if (!best) return null
  const { cells, f: { o, z, ds } } = best
  return proof(o, { yellow: cells, cells: `The six yellow cells only have ${list(ds)} between them.`,
    text: z ? [`Every number except ${z} can only be used once. That’s five numbers for six cells, so there has to be a ${z} too.`, `The red ${o.length === 1 ? 'one clashes' : 'ones clash'} with every ${z} in there.`]
      : ['Six cells and six numbers, and none of them can be used twice. So every one gets used.', 'The red numbers would take one of them away.'] },
  o.flatMap((q) => { const d = unmark(q)[1]; return where(cells, d, c).map((i) => mark(i, d)) }))
}

function sueDeCoq({ c, out }: Board): Proof | null {
  let best: { mid: number[]; line: number[]; box: number[]; o: Mark[]; ds: number[] } | null = null
  const subsets = (a: number[]) => [1, 2, 3, 4].flatMap((n) => combos(a, n)).map((cells) => ({ cells, mask: cells.reduce((m, i) => m | c[i], 0) }))
  for (let l = 0; l < 18; l++) for (let b = 18; b < 27; b++) {
    const mids = UNITS[l].filter((i) => c[i] && UNITS[b].includes(i))
    if (mids.length < 2) continue
    const ls = subsets(UNITS[l].filter((i) => c[i] && !UNITS[b].includes(i))), bs = subsets(UNITS[b].filter((i) => c[i] && !UNITS[l].includes(i)))
    for (const n of [2, 3]) for (const mid of combos(mids, n)) {
      const m = mid.reduce((x, i) => x | c[i], 0)
      if (size(m) < n + 2) continue
      for (const p of ls) for (const q of bs) {
        if (p.mask & q.mask || size(m | p.mask | q.mask) !== n + p.cells.length + q.cells.length) continue
        const f = full([...mid, ...p.cells, ...q.cells], c, out, false)
        if (f && (!best || f.o.length > best.o.length)) best = { mid, line: p.cells, box: q.cells, o: f.o, ds: f.ds }
      }
    }
  }
  if (!best) return null
  const { mid, line, box, o, ds } = best, n = mid.length + line.length + box.length
  return proof(o, { yellow: mid, green: line, pink: box, cells: 'The yellow cells are in a line and a box at once. Green helps in the line, and pink helps in the box.',
    text: [`The coloured cells only have ${list(ds)} between them. That’s ${n} numbers for ${n} cells, and none of them can be used twice.`, 'So every one gets used, and the red numbers would take one away.'] },
  o.flatMap((m) => { const d = unmark(m)[1]; return where([...mid, ...line, ...box], d, c).map((i) => mark(i, d)) }))
}

function fireworks({ c, out }: Board): Proof | null {
  for (const p of CELLS) {
    if (!c[p]) continue
    const row = UNITS[rowOf(p)].filter((i) => boxOf(i) !== boxOf(p)), col = UNITS[9 + colOf(p)].filter((i) => boxOf(i) !== boxOf(p))
    const live = DIGITS.filter((d) => where(UNITS[rowOf(p)], d, c).length && where(UNITS[9 + colOf(p)], d, c).length)
    for (const [n, a, b] of [[3, 1, 1], [4, 2, 1], [4, 1, 2]]) for (const ds of combos(live, n)) {
      const r = uniq(ds.flatMap((d) => where(row, d, c))), k = uniq(ds.flatMap((d) => where(col, d, c)))
      if (r.length > a || k.length > b || r.length + k.length !== n - 1) continue
      const cells = [p, ...r, ...k]
      const o = out.filter((m) => { const [i, d] = unmark(m); return cells.includes(i) && !ds.includes(d) })
      if (!o.length) continue
      return proof(o, { yellow: [p], green: [...r, ...k], tint: [...UNITS[rowOf(p)], ...UNITS[9 + colOf(p)]], cells: 'Yellow is the corner. The green cells are along its row and its column.',
        text: [`Outside the corner’s box, ${list(ds)} have nowhere else to go in this row and column. If one isn’t in a green cell, it has to be in the corner.`, `So those ${NUM[n]} numbers fill the ${NUM[n]} cells, and nothing else fits.`] },
      ds.flatMap((d) => where(cells, d, c).map((i) => mark(i, d))))
    }
  }
  return null
}

function chute({ c, v, out }: Board): Proof | null {
  const pairs = CELLS.filter((i) => size(c[i]) === 2)
  for (const [a, b] of combos(pairs, 2)) {
    if (c[a] !== c[b] || sees(a, b)) continue
    for (const rows of [true, false]) {
      const [r, k] = rows ? [rowOf, colOf] : [colOf, rowOf], band = Math.floor(r(a) / 3)
      if (Math.floor(r(b) / 3) !== band) continue
      const last = CELLS.filter((i) => Math.floor(r(i) / 3) === band && ![r(a), r(b)].includes(r(i)) && ![k(a), k(b)].some((x) => Math.floor(x / 3) === Math.floor(k(i) / 3)))
      for (const x of digitsOf(c[a])) {
        const y = digitsOf(c[a]).find((d) => d !== x)!
        if (last.some((i) => v[i] === x || has(c[i], x))) continue
        const o = out.filter((m) => { const [i, d] = unmark(m); return d === y && sees(i, a) && sees(i, b) })
        if (!o.length) continue
        return proof(o, { green: [a, b], yellow: last, cells: `The green cells are twins. Look for a ${x} in the three yellow cells.`,
          text: [`If both twins were ${x}, the ${x} in the third box would have to be in a yellow cell. There’s no room for one there.`, `So at least one twin is ${y}, and the red ${o.length === 1 ? 'one clashes' : 'ones clash'} with both.`] },
        [a, b].map((i) => mark(i, y)))
      }
    }
  }
  return null
}

function skLoop({ c, v, out }: Board): Proof | null {
  for (const [r1, r2] of combos([0, 1, 2, 3, 4, 5, 6, 7, 8], 2)) for (const [k1, k2] of combos([0, 1, 2, 3, 4, 5, 6, 7, 8], 2)) {
    if (Math.floor(r1 / 3) === Math.floor(r2 / 3) || Math.floor(k1 / 3) === Math.floor(k2 / 3)) continue
    const corners = [r1 * 9 + k1, r1 * 9 + k2, r2 * 9 + k2, r2 * 9 + k1]
    if (corners.some((i) => !v[i])) continue
    const arm = (p: number, u: number) => UNITS[u].filter((i) => i !== p && boxOf(i) === boxOf(p) && c[i])
    const [A, B, C, D] = corners
    const arms = [arm(A, rowOf(A)), arm(B, rowOf(B)), arm(B, 9 + colOf(B)), arm(C, 9 + colOf(C)), arm(C, rowOf(C)), arm(D, rowOf(D)), arm(D, 9 + colOf(D)), arm(A, 9 + colOf(A))]
    if (arms.some((a) => !a.length)) continue
    const mask = arms.map((a) => a.reduce((m, i) => m | c[i], 0))
    if (mask.some((m, k) => m & ~(mask[(k + 1) % 8] | mask[(k + 7) % 8]))) continue
    const n = arms.flat().length
    // Each number has to be counted in enough of the eight links to reach every group that has it. If the fewest
    // that can do it add up to the number of cells, every one of them is used, exactly once.
    const covers = DIGITS.map((d) => {
      const arm = mask.map((m) => has(m, d))
      const ways = Array.from({ length: 256 }, (_, w) => w).filter((w) => arm.every((on, k) => (on ? w & (1 << k) || w & (1 << ((k + 7) % 8)) : true) && (!(w & (1 << k)) || (on && arm[(k + 1) % 8]))))
      const least = Math.min(...ways.map((w) => size(w & 255)), 9)
      return { least: arm.some(Boolean) ? least : 0, ways: ways.filter((w) => size(w & 255) === least) }
    })
    if (covers.reduce((t, x) => t + x.least, 0) !== n) continue
    const ok = (m: Mark) => { const [i, d] = unmark(m); return covers[d - 1].ways.some((w) => arms.some((g, k) => w & (1 << k) && (g.includes(i) ? !!(w & (1 << ((k + 7) % 8))) : !arms[(k + 1) % 8].includes(i) && allSee(where([...g, ...arms[(k + 1) % 8]], d, c), i)))) }
    if (!out.every(ok)) continue
    return proof(out, { yellow: [0, 1, 4, 5].flatMap((k) => arms[k]), green: [2, 3, 6, 7].flatMap((k) => arms[k]), tint: corners,
      cells: `Four filled cells make a rectangle, with ${n} empty cells around them.`,
      text: [`Each group of cells shares numbers with the next one round the ring. Count them all up and there are only just enough for the ${n} cells.`, 'So every shared number gets used where it’s shared, and nobody else can have it.'] },
    arms.flatMap((a, k) => digitsOf(mask[k] & mask[(k + 1) % 8]).flatMap((d) => where(a, d, c).map((i) => mark(i, d)))))
  }
  return null
}

function exocet({ c, v, out }: Board): Proof | null {
  for (const rows of [true, false]) {
    const at = (l: number, x: number) => (rows ? l * 9 + x : x * 9 + l)
    const any = (i: number, m: number) => !!(c[i] & m) || (!!v[i] && has(m, v[i]))
    for (let band = 0; band < 3; band++) for (let b = 0; b < 3; b++) for (let p = 0; p < 3; p++) for (let e = 0; e < 3; e++) {
      const lines = [0, 1, 2].map((k) => band * 3 + k), xs = [0, 1, 2].map((k) => b * 3 + k), pb = lines[p]
      const base = xs.filter((_, k) => k !== e).map((x) => at(pb, x))
      if (base.some((i) => !c[i])) continue
      const m = c[base[0]] | c[base[1]]
      if (size(m) < 3 || size(m) > 4) continue
      const others = [0, 1, 2].filter((k) => k !== b), rest = lines.filter((l) => l !== pb)
      const spots = others.map((k) => [0, 1, 2].flatMap((q) => rest.map((l) => ({ x: k * 3 + q, t: at(l, k * 3 + q), side: at(rest.find((o) => o !== l)!, k * 3 + q) }))).filter((s) => c[s.t] && !any(s.side, m)))
      for (const s1 of spots[0]) for (const s2 of spots[1]) {
        const cross = [xs[e], s1.x, s2.x], away = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((l) => !lines.includes(l))
        if (digitsOf(m).some((d) => away.filter((l) => cross.some((x) => any(at(l, x), bit(d)))).length > 2)) continue
        // A base number needs two rows further down and a green cell to go in, or it's not one of the two
        const dead = (d: number) => away.filter((l) => cross.some((x) => any(at(l, x), bit(d)))).length < 2 || !has(c[s1.t] | c[s2.t], d)
        const o = out.filter((q) => { const [i, d] = unmark(q); return has(m, d) ? dead(d) && [...base, s1.t, s2.t].includes(i) : [s1.t, s2.t].includes(i) })
        if (!o.length) continue
        return proof(o, { yellow: base, green: [s1.t, s2.t], tint: away.flatMap((l) => cross.map((x) => at(l, x))), cells: 'The two green cells are secret copies of the two yellow ones.',
          text: [`Whatever two numbers the yellow cells are, the three tinted ${rows ? 'columns' : 'rows'} only have room for them twice each. The third one has to go in a green cell.`, `So the green cells get the same two numbers as the yellow ones: two of ${list(digitsOf(m))}. Nothing else fits.`] },
        [...base, s1.t, s2.t].flatMap((i) => digitsOf(c[i] & m).map((d) => mark(i, d))))
      }
    }
  }
  return null
}

function pairs({ c, out }: Board): Proof | null {
  const all = alsOf(c, 3).sort((a, b) => a.cells.length - b.cells.length), [t, z] = unmark(out[0])
  const near = all.filter((a) => a.at[z].length && !a.cells.includes(t) && allSee(a.at[z], t))
  let best: { b: number; use: Als[]; n: number } | null = null
  for (const b of CELLS) {
    if (b === t || !c[b] || size(c[b]) > 5) continue
    const use: Als[] = []
    const ok = digitsOf(c[b]).every((y) => {
      if (y === z) return sees(t, b)
      const s = near.find((a) => a.at[y].length && !a.cells.includes(b) && allSee(a.at[y], b))
      if (s) use.push(s)
      return !!s
    })
    if (!ok || !use.length) continue
    const n = uniq(use.flatMap((a) => a.cells)).length
    if (!best || n < best.n) best = { b, use, n }
  }
  if (!best) return null
  const { b, use } = best, green = uniq(use.flatMap((a) => a.cells))
  return proof([out[0]], { yellow: [t, b], green, cells: 'Look at the two yellow cells together. The green ones say which pairs won’t work.',
    text: [`Say ${cellName(t)} is ${z}. Then try everything the other yellow cell could be: ${list(digitsOf(c[b]).filter((y) => y !== z || !sees(t, b)))}.`, `Every time, ${green.length === 1 ? 'the green cell runs' : 'some green cells run'} out of numbers. So the ${z} can’t be right.`] },
  digitsOf(c[b]).map((y) => mark(b, y)))
}

/* ---------- One number, sets of lines ---------- */

function finned({ c, out }: Board, n: number): Proof | null {
  const d = unmark(out[0])[1], name = n === 2 ? 'X-Wing' : 'Swordfish'
  let best: Proof | null = null
  for (const rows of [true, false]) {
    const at = (l: number, x: number) => (rows ? l * 9 + x : x * 9 + l), N = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    const line = N.map((l) => N.filter((x) => has(c[at(l, x)], d)))
    for (const base of combos(N.filter((l) => line[l].length && line[l].length <= n + 2), n)) for (const cover of combos(uniq(base.flatMap((l) => line[l])), n)) {
      const cells = base.flatMap((l) => line[l].map((x) => at(l, x)))
      const fins = cells.filter((i) => !cover.includes(rows ? colOf(i) : rowOf(i))), body = cells.filter((i) => !fins.includes(i))
      if (!fins.length || fins.some((i) => boxOf(i) !== boxOf(fins[0]))) continue
      const o = out.filter((m) => { const [i, e] = unmark(m), [l, x] = rows ? [rowOf(i), colOf(i)] : [colOf(i), rowOf(i)]; return e === d && !base.includes(l) && cover.includes(x) && allSee(fins, i) })
      if (!o.length || (best && o.length <= best.out.length)) continue
      const of = (k: (i: number) => number, a: number[], solid: boolean): Link[] => uniq(a.map(k)).flatMap((q) => { const s = a.filter((i) => k(i) === q); return s.slice(1).map((i, j) => ({ a: mark(s[j], d), b: mark(i, d), solid })) })
      const [along, across] = rows ? [rowOf, colOf] : [colOf, rowOf]
      best = proof(o, { digit: d, yellow: body, green: fins, links: [...of(along, cells, true), ...of(across, body, false)],
        cells: `The yellow cells are nearly ${n === 2 ? 'an' : 'a'} ${name}. The green ${fins.length === 1 ? 'one spoils' : 'ones spoil'} it.`,
        lines: `Each solid line has to have ${d === 8 ? 'an' : 'a'} ${d} on it. Each dashed one can only have one.`,
        text: [`If green is wrong, it works like a normal ${name}. If green is right, it blocks its own box.`, `The red ${o.length === 1 ? 'one goes' : 'ones go'} either way.`] },
      cells.map((i) => mark(i, d)))
    }
  }
  return best
}

function franken({ c, out }: Board): Proof | null {
  const [, d] = unmark(out[0]), at = UNITS.map((u) => where(u, d, c))
  let best: Proof | null = null
  for (const rows of [true, false]) {
    const lines = (r: boolean) => (r ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [9, 10, 11, 12, 13, 14, 15, 16, 17]), boxes = [18, 19, 20, 21, 22, 23, 24, 25, 26]
    for (const base of combos([...lines(rows), ...boxes].filter((u) => at[u].length > 1), 3)) {
      const cells = base.flatMap((u) => at[u])
      if (new Set(cells).size !== cells.length) continue
      const options = [...lines(!rows), ...boxes].filter((u) => !base.includes(u))
      const search = (cover: number[]): number[][] => {
        const open = cells.find((i) => !cover.some((u) => UNITS[u].includes(i)))
        if (open === undefined) return cover.length === 3 ? [cover] : []
        return cover.length === 3 ? [] : options.filter((u) => UNITS[u].includes(open)).flatMap((u) => search([...cover, u]))
      }
      for (const cover of search([])) {
        const o = out.filter((m) => { const [i, e] = unmark(m), n = cover.filter((u) => UNITS[u].includes(i)).length; return e === d && (cells.includes(i) ? n > 1 : n > 0) })
        if (!o.length || (best && o.length <= best.out.length)) continue
        const name = (u: number) => (u < 9 ? `row ${u + 1}` : u < 18 ? `column ${u - 8}` : `the ${['top left', 'top middle', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom middle', 'bottom right'][u - 18]} box`)
        best = proof(o, { digit: d, yellow: cells, tint: base.flatMap((u) => UNITS[u]), cells: `Look at the ${d}s in the yellow cells.`,
          text: [`In ${list(base.map(name))}, ${d} can only go in the yellow cells. That’s three ${d}s.`, `They all have to fit in ${list(cover.map(name))}, so they use up all three. The red ones are out.`] },
        cells.map((i) => mark(i, d)))
      }
    }
  }
  return best
}

function overlay({ c, v, out }: Board): Proof | null {
  const [, d] = unmark(out[0]), mine = out.filter((m) => unmark(m)[1] === d), used = new Set<number>()
  const rows = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((r) => UNITS[r].filter((i) => v[i] === d || (!v[i] && has(c[i], d)))).sort((a, b) => a.length - b.length)
  let ways = 0
  const go = (k: number, picked: number[]) => {
    if (k === 9) { ways++; picked.forEach((i) => used.add(i)); return }
    for (const i of rows[k]) if (!picked.some((p) => sees(p, i))) go(k + 1, [...picked, i])
  }
  go(0, [])
  if (!ways || mine.some((m) => used.has(unmark(m)[0]))) return null
  const yellow = CELLS.filter((i) => used.has(i) && !v[i])
  return proof(mine, { digit: d, yellow, cells: `Every way to finish the ${d}s only uses the yellow cells.`,
    text: [`There ${ways === 1 ? 'is just one way' : `are ${ways} ways`} to place all the ${d}s left. Together, they only ever use the yellow cells.`, `The red ${mine.length === 1 ? 'one is' : 'ones are'} never used, so ${mine.length === 1 ? 'it goes' : 'they go'}.`] },
  yellow.map((i) => mark(i, d)))
}

/* ---------- Colours ---------- */

function colours({ c, out }: Board, many: boolean): Proof | null {
  const joins = new Map<Mark, Set<Mark>>(), join = (a: Mark, b: Mark) => { for (const [x, y] of [[a, b], [b, a]]) joins.set(x, (joins.get(x) ?? new Set()).add(y)) }
  const ds = many ? DIGITS : [unmark(out[0])[1]]
  for (const d of ds) for (const u of UNITS) { const p = where(u, d, c); if (p.length === 2) join(mark(p[0], d), mark(p[1], d)) }
  if (many) for (const i of CELLS) { const p = digitsOf(c[i]); if (p.length === 2) join(mark(i, p[0]), mark(i, p[1])) }
  const done = new Set<Mark>()
  for (const first of joins.keys()) {
    if (done.has(first)) continue
    const side = new Map<Mark, number>([[first, 0]]), queue = [first], links: Link[] = []
    for (const m of queue) for (const n of joins.get(m)!) if (!side.has(n)) { side.set(n, 1 - side.get(m)!); queue.push(n); links.push({ a: m, b: n, solid: true }) }
    queue.forEach((m) => done.add(m))
    const clash = (a: Mark, b: Mark) => { const [i, d] = unmark(a), [j, e] = unmark(b); return a !== b && ((i === j && d !== e) || (d === e && sees(i, j))) }
    for (const bad of [0, 1]) {
      const all = queue.filter((m) => side.get(m) === bad)
      if (!all.includes(out[0])) continue
      const two = all.flatMap((a) => all.filter((b) => clash(a, b)).map((b) => [a, b]))[0]
      const empty = two ? undefined : CELLS.find((i) => c[i] && !all.some((m) => unmark(m)[0] === i) && digitsOf(c[i]).every((d) => all.some((m) => unmark(m)[1] === d && sees(unmark(m)[0], i))))
      if (!two && empty === undefined) continue
      const o = out.filter((m) => all.includes(m)), dots = Object.fromEntries(queue.map((m) => [m, side.get(m) === bad ? 'yellow' as const : 'green' as const]))
      const inCell = two && unmark(two[0])[0] === unmark(two[1])[0]
      return proof(o, { links, dots, yellow: two ? uniq(two.map((m) => unmark(m)[0])) : [empty!], blue: [], cells: 'Every line joins two numbers where one is right and one is wrong. So they take turns: green, yellow, green, yellow.',
        lines: 'Either all the greens are right, or all the yellows are.',
        text: [two ? `Now look at the yellow ${inCell ? 'cell. It has two yellow numbers in it' : `cells. They’re two yellow ${unmark(two[0])[1]}s that share a row, column or box`}, and they can’t both be right.` : 'Now look at the yellow cell. If yellow were right, every number in it would be blocked.', 'So yellow is wrong everywhere, and all the greens are right.'] }, queue)
    }
  }
  return null
}

/* ---------- Chains ---------- */

/** A stop on a chain: "the number is in one of these cells" */
interface Stop { cells: number[]; d: number; key: string }
interface Strong { to: Stop; why?: { kind: 'team' | 'rectangle' | 'pattern'; cells: number[]; ds: number[] } }
interface Kinds { one?: boolean; pairsOnly?: boolean; groups?: boolean; teams?: boolean; rects?: boolean; patterns?: boolean }

const stop = (cells: number[], d: number): Stop => { const s = [...cells].sort((a, b) => a - b); return { cells: s, d, key: `${d}:${s.join()}` } }
const weak = (a: Stop, b: Stop) => (a.d === b.d ? !hit(a.cells, b.cells) && a.cells.every((i) => allSee(b.cells, i)) : a.cells.length === 1 && b.cells.length === 1 && a.cells[0] === b.cells[0])
const isGroup = (cells: number[]) => cells.length < 4 && cells.every((i) => boxOf(i) === boxOf(cells[0])) && (cells.every((i) => rowOf(i) === rowOf(cells[0])) || cells.every((i) => colOf(i) === colOf(cells[0])))

function strongLinks(c: number[], only: number, k: Kinds) {
  const from = new Map<string, { s: Stop; to: Strong[] }>()
  const add = (a: Stop, b: Stop, why?: Strong['why']) => { for (const [x, y] of [[a, b], [b, a]]) { const e = from.get(x.key) ?? { s: x, to: [] }; from.set(x.key, e); if (!e.to.some((t) => t.to.key === y.key)) e.to.push({ to: y, why }) } }
  const ds = k.one ? [only] : DIGITS
  if (!k.one) for (const i of CELLS) { const p = digitsOf(c[i]); if (p.length === 2) add(stop([i], p[0]), stop([i], p[1])) }
  if (k.pairsOnly) return from
  for (const d of ds) for (const u of UNITS) {
    const p = where(u, d, c)
    if (p.length === 2) add(stop([p[0]], d), stop([p[1]], d))
    else if (k.groups && p.length > 2 && p.length < 7) for (let n = 1; n <= 3; n++) for (const g of combos(p, n)) { const rest = p.filter((i) => !g.includes(i)); if (isGroup(g) && isGroup(rest)) add(stop(g, d), stop(rest, d)) }
  }
  if (k.teams) for (const a of alsOf(c, 3)) if (a.cells.length > 1) for (const [x, y] of combos(digitsOf(a.mask), 2)) add(stop(a.at[x], x), stop(a.at[y], y), { kind: 'team', cells: a.cells, ds: digitsOf(a.mask) })
  if (k.rects) for (const [r, s] of combos([0, 1, 2, 3, 4, 5, 6, 7, 8], 2)) for (const [p, q] of combos([0, 1, 2, 3, 4, 5, 6, 7, 8], 2)) {
    const cells = [r * 9 + p, r * 9 + q, s * 9 + p, s * 9 + q]
    if (new Set(cells.map(boxOf)).size !== 2) continue
    const both = cells.reduce((m, i) => m & c[i], 511)
    for (const ab of combos(digitsOf(both), 2)) {
      const extra = digitsOf(cells.reduce((m, i) => m | c[i], 0)).filter((d) => !ab.includes(d)), why = { kind: 'rectangle' as const, cells, ds: ab }
      if (extra.length === 2) add(stop(where(cells, extra[0], c), extra[0]), stop(where(cells, extra[1], c), extra[1]), why)
      if (extra.length === 1) { const at = where(cells, extra[0], c); for (const i of at) if (at.length > 1) add(stop([i], extra[0]), stop(at.filter((x) => x !== i), extra[0]), why) }
    }
  }
  if (k.patterns) for (const d of ds) {
    for (let b = 18; b < 27; b++) { // One row and one column of a box, meeting in a shared cell
      const p = where(UNITS[b], d, c)
      for (const r of uniq(p.map(rowOf))) for (const q of uniq(p.map(colOf))) { const a = p.filter((i) => rowOf(i) === r), e = p.filter((i) => colOf(i) === q && rowOf(i) !== r); if (a.length && e.length && a.length + e.length === p.length) add(stop(a, d), stop(e, d), { kind: 'pattern', cells: p, ds: [d] }) }
    }
    for (const off of [0, 9]) for (const [x, y] of combos([0, 1, 2, 3, 4, 5, 6, 7, 8].map((l) => where(UNITS[off + l], d, c)), 2)) {
      const line = off ? rowOf : colOf
      for (const [two, more] of [[x, y], [y, x]]) {
        if (two.length !== 2) continue
        const same = more.filter((i) => two.some((t) => line(t) === line(i))), extra = more.filter((i) => !same.includes(i))
        if (!extra.length || !isGroup(extra) || !same.length) continue
        for (const t of two) { const pair = [t, ...same.filter((i) => line(i) === line(t))]; if (pair.length === 2) add(stop(extra, d), stop(pair, d), { kind: 'pattern', cells: [...two, ...more], ds: [d] }) }
      }
    }
  }
  if (k.patterns && !k.one) {
    const two = CELLS.filter((i) => size(c[i]) === 2)
    for (const h of CELLS.filter((i) => size(c[i]) === 3)) for (const [a, b] of combos(two.filter((i) => sees(i, h)), 2)) {
      const z = c[a] & c[b] & ~c[h], x = c[a] & c[h], y = c[b] & c[h], e = c[h] & ~x & ~y
      if (size(z) === 1 && size(x) === 1 && size(y) === 1 && x !== y && size(e) === 1) add(stop([h], digitsOf(e)[0]), stop([a, b], digitsOf(z)[0]), { kind: 'pattern', cells: [h, a, b], ds: digitsOf(c[h] | z) })
    }
  }
  return from
}

function chain({ c, out }: Board, k: Kinds): Proof | null {
  const links = strongLinks(c, unmark(out[0])[1], k)
  const byDigit = DIGITS.reduce((m, d) => m.set(d, [...links.values()].filter((e) => e.s.d === d)), new Map<number, { s: Stop; to: Strong[] }[]>())
  const next = (v: Stop) => [...byDigit.get(v.d)!, ...(v.cells.length === 1 ? digitsOf(c[v.cells[0]] & ~bit(v.d)).flatMap((d) => links.get(`${d}:${v.cells[0]}`) ?? []) : [])].filter((e) => weak(v, e.s))
  let best: { path: { off: Stop; on: Stop; why?: Strong['why'] }[]; out: Mark[]; loop: boolean } | null = null
  for (const m of out.slice(0, 12)) {
    const [t, z] = unmark(m), T = stop([t], z)
    interface Node { off: Stop; on: Stop; why?: Strong['why']; prev?: Node; n: number }
    const seen = new Set<string>(), queue: Node[] = []
    const push = (v: Stop, prev?: Node) => { for (const e of next(v)) { if (seen.has(e.s.key)) continue; seen.add(e.s.key); for (const s of e.to) queue.push({ off: e.s, on: s.to, why: s.why, prev, n: (prev?.n ?? 0) + 1 }) } }
    push(T)
    const reached = new Set<string>()
    let found = 0
    for (const node of queue) {
      if (best && best.out.length === out.length && node.n >= best.path.length) break
      if (found && node.n > found + 1) break
      if (weak(node.on, T)) {
        const path: Node[] = []
        for (let q: Node | undefined = node; q; q = q.prev) path.unshift(q)
        const A = path[0].off, B = node.on, clash = (x: Mark, p: Stop, q: Stop) => { const [i, d] = unmark(x), s = stop([i], d); return weak(s, p) && weak(s, q) }
        const loop = A.key !== B.key && weak(B, A)
        const o = out.filter((x) => clash(x, A, B) || (loop && path.some((p, j) => j > 0 && clash(x, path[j - 1].on, p.off))))
        found ||= node.n
        if (!best || o.length > best.out.length || (o.length === best.out.length && path.length < best.path.length)) best = { path, out: o, loop }
        continue
      }
      if (node.n > 14 || reached.has(node.on.key)) continue
      reached.add(node.on.key)
      push(node.on, node)
    }
  }
  if (!best) return null
  const { path, loop, out: o } = best, A = path[0].off, B = path[path.length - 1].on, same = A.key === B.key
  const line = (a: Stop, b: Stop, solid: boolean): Link | null => { const [p, q] = nearest(a.cells, b.cells); return p === q && a.d === b.d ? null : { a: mark(p, a.d), b: mark(q, b.d), solid } }
  const drawn = path.flatMap((p, j) => [j ? line(path[j - 1].on, p.off, false) : null, line(p.off, p.on, true)]).concat(loop ? [line(B, A, false)] : []).filter((l): l is Link => !!l)
  const stops = path.flatMap((p) => [p.off, p.on]), marks = uniq(stops.flatMap((s) => s.cells.map((i) => mark(i, s.d)))), whys = path.flatMap((p) => p.why ?? [])
  const ends = loop ? [] : uniq([...A.cells, ...B.cells]), pink = uniq(whys.flatMap((w) => w.cells)).filter((i) => !ends.includes(i)), mid = uniq(stops.flatMap((s) => s.cells)).filter((i) => !ends.includes(i) && !pink.includes(i))
  const spot = (s: Stop) => cellName(s.cells[0]), wide = A.cells.length > 1 || B.cells.length > 1
  const extra = uniq([...(stops.some((s) => s.cells.length > 1 && isGroup(s.cells)) && !whys.length ? ['Two or three circled numbers side by side count as one.'] : []),
    ...whys.map((w) => (w.kind === 'team' ? 'The pink cells are a team. Take one number away, and they have to use all the others.' : w.kind === 'rectangle' ? `If the pink corners only had ${list(w.ds)}, you could swap them and the puzzle would have two answers. So one of the extra numbers has to be right.` : 'The pink cells are a small pattern: if one part of it is wrong, another part has to be right.'))])
  const red = o.length === 1 ? 'The red one clashes' : 'The red ones clash'
  const text = loop ? ['The lines go all the way round in a circle: right, wrong, right, wrong. So every dashed line has a right number at one end.', `${red} with both ends of one, so ${o.length === 1 ? 'it goes' : 'they go'}.`]
    : same && wide ? [`Say none of the green cells is ${A.d}. Follow the lines round and you’re back where you started, and one of them has to be.`, `So one of the green cells is always ${A.d}. ${red} with all of them.`]
    : same ? [`Say ${spot(A)} isn’t ${A.d}. Follow the lines round and you’re back where you started, and it has to be ${A.d}.`, `So it’s ${A.d}, whatever happens.`]
      : [A.d !== B.d && wide ? `One green end is about the ${A.d}, the other about the ${B.d}. Say there’s no ${A.d} at the first. Follow the lines, and there has to be a ${B.d} at the other.` : A.d === B.d ? `Start at one green end and say it isn’t ${A.d}. Follow the lines, and the other green end has to be ${A.d}.` : `Start at ${spot(A)} and say it isn’t ${A.d}. Follow the lines, and ${spot(B)} has to be ${B.d}.`, `So one end is always right. ${red} with both.`]
  return proof(o, { green: ends, yellow: mid, pink, links: drawn, dots: Object.fromEntries(marks.map((m) => [m, 'plain' as const])), digit: k.one ? A.d : undefined,
    cells: loop ? 'These cells join up in a circle.' : same ? `The chain starts and ends at the green cell${wide ? 's' : ''}.` : 'The chain runs from one green end to the other.',
    lines: 'Solid line: if one end is wrong, the other is right. Dashed: they can’t both be right.', text: [text[0], ...extra, text[1]] }, marks)
}

/** Four corners that would have two answers if they only had the same two numbers. No chain needed. */
function rectangle({ c, out }: Board): Proof | null {
  let best: Proof | null = null
  const N = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  for (const [r, s] of combos(N, 2)) for (const [p, q] of combos(N, 2)) {
    const cells = [r * 9 + p, r * 9 + q, s * 9 + p, s * 9 + q]
    if (new Set(cells.map(boxOf)).size !== 2) continue
    for (const ab of combos(digitsOf(cells.reduce((m, i) => m & c[i], 511)), 2)) {
      const pair = bit(ab[0]) | bit(ab[1]), roof = cells.filter((i) => c[i] !== pair), extra = digitsOf(cells.reduce((m, i) => m | c[i], 0) & ~pair)
      const first = `If all four corners only had ${list(ab)}, you could swap them round and the puzzle would have two answers.`
      const use = (o: Mark[], green: number[], last: string, links: Link[] = []) => { if (o.length && o.length > (best?.out.length ?? 0)) best = proof(o, { yellow: cells.filter((i) => !green.includes(i)), green, links, cells: `Four corners of a rectangle, and they all have ${list(ab)}.`, text: [first, last] }, cells.flatMap((i) => ab.map((d) => mark(i, d)))) }
      const red = (o: Mark[]) => (o.length === 1 ? 'the red one goes' : 'the red ones go')
      if (roof.length === 1) { const o = out.filter((m) => { const [i, d] = unmark(m); return i === roof[0] && ab.includes(d) }); use(o, roof, `So the green corner has to be something else, and ${red(o)}.`) }
      if (extra.length === 1 && roof.length > 1) { const z = extra[0], at = where(cells, z, c), o = out.filter((m) => { const [i, d] = unmark(m); return d === z && !at.includes(i) && allSee(at, i) }); use(o, at, `So one of the green corners has to be ${z}, and ${red(o)}.`) }
      if (roof.length === 2 && sees(roof[0], roof[1])) for (const [x, y] of [ab, [ab[1], ab[0]]]) {
        const u = UNITS.find((k) => roof.every((i) => k.includes(i)) && where(k, x, c).length === 2)
        if (!u) continue
        const o = out.filter((m) => { const [i, d] = unmark(m); return roof.includes(i) && d === y })
        use(o, roof, `One green corner has to be ${x}, because it has nowhere else to go in that line. If the other were ${y}, that’s exactly what you’d get. So ${red(o)}.`, [{ a: mark(roof[0], x), b: mark(roof[1], x), solid: true }])
      }
    }
  }
  return best
}

/* ---------- Just try it ---------- */

function tryIt({ c, v, out }: Board): Proof | null {
  let best: { m: Mark; steps: { i: number; d: number }[]; stuck: number[]; what: string } | null = null
  for (const m of out.slice(0, 8)) {
    const [t, z] = unmark(m), left = [...c], put = new Map<number, number>()
    const order: { i: number; d: number; from: number[] }[] = [], gone = new Map<Mark, number>()
    const place = (i: number, d: number, from: number[]) => { const k = order.length; order.push({ i, d, from }); put.set(i, k)
      for (const e of digitsOf(left[i])) if (e !== d) gone.set(mark(i, e), k)
      left[i] = 0
      for (const p of PEERS[i]) if (!put.has(p) && has(left[p], d)) { left[p] &= ~bit(d); gone.set(mark(p, d), k) } }
    place(t, z, [])
    let end: { from: number[]; stuck: number[]; what: string } | null = null
    const why = (i: number) => digitsOf(c[i]).flatMap((d) => gone.get(mark(i, d)) ?? [])
    while (!end && order.length < 60) {
      const dead = CELLS.find((i) => c[i] && !put.has(i) && !left[i])
      if (dead !== undefined) { end = { from: why(dead), stuck: [dead], what: 'the red cell has nothing left' }; break }
      let move: [number, number, number[]] | null = null
      for (const i of CELLS) if (!put.has(i) && size(left[i]) === 1) { move = [i, digitsOf(left[i])[0], why(i)]; break }
      for (let u = 0; u < 27 && !end && !move; u++) for (const d of DIGITS) {
        if (UNITS[u].some((i) => v[i] === d || (put.has(i) && order[put.get(i)!].d === d))) continue
        const p = UNITS[u].filter((i) => !put.has(i) && has(left[i], d)), from = UNITS[u].flatMap((i) => (has(c[i], d) && !p.includes(i) ? gone.get(mark(i, d)) ?? [] : []))
        if (!p.length) { end = { from, stuck: UNITS[u], what: `the red ${u < 9 ? 'row' : u < 18 ? 'column' : 'box'} has nowhere for its ${d}` }; break }
        if (p.length === 1) { move = [p[0], d, from]; break }
      }
      if (end) break
      if (!move) break
      place(...move)
    }
    if (!end) continue
    const need = new Set<number>(end.from), todo = [...need]
    while (todo.length) for (const f of order[todo.pop()!].from) if (!need.has(f)) { need.add(f); todo.push(f) }
    need.add(0)
    const steps = [...need].sort((a, b) => a - b).map((k) => order[k])
    if (!best || steps.length < best.steps.length) best = { m, steps, stuck: end.stuck, what: end.what }
  }
  if (!best) return null
  const { m, steps, stuck, what } = best, [t, z] = unmark(m), rest = steps.slice(1).map((s) => s.i)
  return proof([m], { green: [t], yellow: rest, red: stuck.filter((i) => i !== t && !rest.includes(i)), blue: [], trial: Object.fromEntries(steps.map((s, k) => [s.i, { d: s.d, n: k + 1 }])),
    cells: `Try putting ${z} in the green cell and see what happens.`, lines: rest.length ? 'Every yellow number has to follow, in the order of the little numbers. Then the red part can’t be finished.' : undefined,
    text: [`Say the green cell is ${z}. ${rest.length ? 'Then the yellow numbers have to follow, in the order shown.' : ''} Now ${what}.`, `That’s not allowed, so the ${z} was wrong.`] }, [m])
}

const ALL: Kinds = { groups: true, teams: true, rects: true, patterns: true }
const KINDS: Record<number, Kinds> = { 19: { one: true, groups: true, patterns: true }, 22: { one: true }, 23: { pairsOnly: true }, 24: {}, 25: { one: true }, 26: { one: true }, 28: { one: true, groups: true }, 29: {}, 30: { groups: true }, 31: { teams: true }, 32: { rects: true }, 33: { patterns: true } }

export function explain(id: number, c: number[], v: number[], out: Mark[]): Proof | null {
  if (!out.length) return null
  const b = { c, v, out }
  switch (id) {
    case 10: return chute(b)
    case 14: return wxyz(b) ?? teams(b, 3)
    case 15: return teams(b, 3)
    case 16: return fireworks(b)
    case 17: return twinned(b)
    case 27: return skLoop(b)
    case 38: return teams(b, 4)
    case 39: return finned(b, 2)
    case 40: return finned(b, 3)
    case 41: return franken(b)
    case 42: return overlay(b)
    case 43: return pairs(b)
    case 44: case 45: return exocet(b)
    case 46: return sueDeCoq(b)
    case 47: return blossom(b)
    case 34: case 35: case 36: case 37: case 48: return chain(b, {}) ?? tryIt(b) ?? chain(b, ALL)
  }
  if (!(id in KINDS)) return null
  if (id === 32) { const easy = rectangle(b); if (easy) return easy }
  if (id === 22 || id === 24) { const all = colours(b, id === 24); if (all) return all }
  return chain(b, KINDS[id]) ?? chain(b, { ...KINDS[id], one: false, pairsOnly: false, groups: true }) ?? chain(b, ALL)
}
