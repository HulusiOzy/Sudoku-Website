/** How to draw a pattern on the board: which cells to colour, what joins them, and what to say. */
import { cellName, mark, unmark, type Found, type Mark } from './find'
import { CELLS, UNITS, bit, colOf, digitsOf, rowOf } from './sudoku'

/** Joins one small number in two cells. Solid: one of them has to be right. Dashed: they can't both be. */
export interface Link { a: Mark; b: Mark; solid: boolean }
export interface Picture {
  yellow: number[]
  green: number[]
  /** Cells that lose a number */
  blue: number[]
  tint: number[]
  links: Link[]
  /** A third team, and cells where something breaks */
  pink?: number[]
  red?: number[]
  /** Small numbers to circle, with a colour if they have one. Otherwise it's the ends of the links. */
  dots?: Record<string, 'plain' | 'yellow' | 'green'>
  /** Numbers being tried out, in order */
  trial?: Record<number, { d: number; n: number }>
  /** The number it's all about, if there's just one */
  digit?: number
  /** Hints on the practice pages: what the colours are, then what the lines mean */
  cells: string
  lines?: string
  /** The whole explanation */
  text: string[]
}

const WORD = ['', 'one', 'two', 'three', 'four']
const uniq = <T,>(a: T[]) => [...new Set(a)]
const has = (m: number, d: number) => !!(m & bit(d))
const chain = (cells: number[], d: number, solid: boolean): Link[] => cells.slice(1).map((c, k) => ({ a: mark(cells[k], d), b: mark(c, d), solid }))
const BOTH = (d: number) => `A solid line means one of its ends has to be ${d}. A dashed one means they can’t both be.`

/** Null for patterns that don't have a drawing yet. `c` is the small numbers before the pattern is used. */
export function picture(id: number, f: Found | undefined, c: number[]): Picture | null {
  if (!f?.shape.length || !f.out.length) return null
  if (f.pic) return { ...f.pic, text: f.text }
  const at = f.shape.map(unmark), cells = uniq(at.map(([i]) => i)), ds = uniq(at.map(([, d]) => d)), d = ds[0]
  const lost = uniq(f.out.map((m) => unmark(m)[0])), blue = lost.filter((i) => !cells.includes(i))
  const od = unmark(f.out[0])[1], blues = blue.length === 1 ? 'The blue cell' : 'The blue cells'
  const near = `${blue.length === 1 ? 'it shares' : 'they share'} a row, column or box with`
  const base: Picture = { yellow: cells, green: [], blue, tint: [], links: [], cells: '', text: f.text.map((t) => t.replace('They’re circled.', 'They’re in yellow.').replace(/(is|are) crossed out/, '$1 out')) }

  if (id >= 2 && id <= 9) {
    // One group holds them all. For a single number, it's the one where these are its only places.
    const home = UNITS.filter((u) => cells.every((i) => u.includes(i)) && (id > 3 || !u.some((i) => has(c[i], d) && !cells.includes(i))))
    return { ...base, digit: ds.length === 1 ? d : undefined, tint: uniq(home.slice(0, 1).flat()), cells: 'It’s the yellow cells.' }
  }

  if (id === 11 || id === 13) {
    const [h, a, b] = cells, only = (i: number) => digitsOf(c[i] & c[h]).filter((x) => x !== od)[0], x = only(a), y = only(b)
    return { ...base, yellow: [h], green: [a, b],
      links: [{ a: mark(h, x), b: mark(a, x), solid: false }, { a: mark(h, y), b: mark(b, y), solid: false }],
      cells: 'Start at the yellow cell. The green ones are its wings.', lines: 'The lines join the numbers they share. Two joined cells can’t both have it.',
      text: [`If the yellow cell is ${x}, ${cellName(a)} has to be ${od}. If it’s ${y}, ${cellName(b)} has to be ${od}.${id === 13 ? ` Or it’s ${od} itself.` : ''}`,
        `So one of the ${id === 13 ? 'three' : 'green cells'} is always ${od}. ${blues} can’t be ${od}, because ${near} ${id === 13 ? 'all three' : 'both'}.`] }
  }

  if (id === 12) {
    const [a, b, p, q] = cells, link = at.find(([i]) => i === p)![1]
    return { ...base, yellow: [p, q], green: [a, b],
      links: [{ a: mark(a, link), b: mark(p, link), solid: false }, { a: mark(p, link), b: mark(q, link), solid: true }, { a: mark(q, link), b: mark(b, link), solid: false }],
      cells: 'The green cells are twins. The yellow ones link them.', lines: BOTH(link),
      text: [`One of the yellow cells has to be ${link}. If both twins were ${link}, they’d block them both.`, `So at least one twin is ${od}. ${blues} can’t be ${od}, because ${near} both.`] }
  }

  if (id === 18 && /Skyscraper|Kite/.test(f.hint)) {
    const kite = f.hint.includes('Kite'), [e1, b1, b2, e2] = kite ? cells : [cells[1], cells[0], cells[2], cells[3]]
    return { ...base, digit: d, yellow: [b1, b2], green: [e1, e2],
      links: [...chain([e1, b1], d, true), ...chain([b1, b2], d, false), ...chain([b2, e2], d, true)],
      cells: `Look at the ${d}s in the coloured cells.`, lines: BOTH(d),
      text: [`The yellow cells can’t both be ${d}. So one of the green ones has to be.`, `${blues} can’t be ${d}, because ${near} both greens.`] }
  }

  if (id === 18 || id === 20 || id === 21) {
    const n = id === 18 ? 2 : id === 20 ? 3 : 4, fins = f.fins ?? [], body = cells.filter((i) => !fins.includes(i))
    const rows = uniq(cells.map(rowOf)).length === n && uniq(cells.map(rowOf)).every((r) => CELLS.every((i) => rowOf(i) !== r || !has(c[i], d) || cells.includes(i)))
    const [along, across] = rows ? [rowOf, colOf] : [colOf, rowOf]
    const split = (of: (i: number) => number, list: number[]) => uniq(list.map(of)).map((k) => list.filter((i) => of(i) === k).sort((a, b) => a - b))
    const links = [...split(along, cells).flatMap((l) => chain(l, d, true)), ...split(across, body).flatMap((l) => chain(l, d, false))]
    const [a, b] = rows ? ['rows', 'columns'] : ['columns', 'rows'], name = ['', '', 'X-Wing', 'Swordfish', 'Jellyfish'][n]
    return { ...base, digit: d, yellow: body, green: fins, links,
      cells: fins.length ? `The yellow cells are nearly a ${name}. The green ${fins.length === 1 ? 'one spoils' : 'ones spoil'} it.` : `Look at the ${d}s in the yellow cells.`,
      lines: `Each solid line has to have ${d === 8 ? 'an' : 'a'} ${d} on it. Each dashed one can only have one.`,
      text: fins.length
        ? [`If green is wrong, it’s a normal ${name}. If green is right, it blocks its own box.`, `${blues} can’t be ${d} either way.`]
        : [`In these ${WORD[n]} ${a}, ${d} can only go in the yellow cells. They use up the ${d} in ${WORD[n]} ${b}.`, `So ${blue.length === 1 ? 'the blue cell' : 'the blue cells'} can’t be ${d}.`] }
  }
  return null
}

/** Where a small number sits on the board, in cells */
export function spot(m: Mark) {
  const [i, d] = unmark(m), sub = (k: number) => 0.05 + (0.9 * (k + 0.5)) / 3
  return { x: colOf(i) + sub((d - 1) % 3), y: rowOf(i) + sub(Math.floor((d - 1) / 3)) }
}
