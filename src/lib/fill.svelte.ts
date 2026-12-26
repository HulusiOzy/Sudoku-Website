import { prefs } from './prefs.svelte'
import { PEERS, bit, digitsOf, parse } from './sudoku'

/** A board being filled in: numbers, small numbers, what's selected, and undo. */
export class Fill {
  start: number[]
  /** Numbers printed in bold; the rest of `start` was worked out along the way */
  givens: boolean[]
  v = $state<number[]>([])
  n = $state<number[]>([])
  sel = $state(0)
  pencil = $state(false)
  /** Finished, so nothing can be changed */
  locked = false
  past = $state.raw<{ v: number[]; n: number[] }[]>([])
  /** The number just put in, so it can be checked. Undo doesn't count. */
  last = $state.raw<{ i: number; d: number } | null>(null)

  constructor(start: string, puzzle = start) {
    this.start = parse(start)
    this.givens = parse(puzzle).map(Boolean)
    this.v = [...this.start]
    this.n = Array(81).fill(0)
    this.sel = Math.max(0, this.start.indexOf(0))
  }
  get mine() { return this.v.filter((x, i) => x && !this.start[i]).length }
  get full() { return !this.v.includes(0) }
  get text() { return this.v.map((x) => x || '.').join('') }

  private keep() { this.past = [...this.past, { v: [...this.v], n: [...this.n] }] }
  put(d: number) {
    const i = this.sel
    if (this.locked || this.start[i]) return
    if (this.pencil) {
      if (this.v[i]) return
      this.keep(); this.n[i] ^= bit(d)
    } else if (this.v[i] !== d) {
      this.keep()
      this.v[i] = d
      this.n[i] = 0
      if (prefs.autoClear) {
        const mask = ~bit(d)
        for (const p of PEERS[i]) this.n[p] &= mask
      }
      this.last = { i, d }
    }
  }
  /** Ctrl or Shift with a number: adds the small number, or takes it away if it's there */
  small(d: number) {
    const i = this.sel
    if (this.locked || this.start[i] || this.v[i]) return
    this.keep(); this.n[i] ^= bit(d)
  }
  erase() {
    const i = this.sel
    if (this.locked || this.start[i] || !(this.v[i] || this.n[i])) return
    this.keep(); this.v[i] = 0; this.n[i] = 0
  }
  /** Back to the numbers it started with. Undo brings everything back. */
  reset() {
    if (this.locked || !(this.mine || this.n.some(Boolean))) return
    this.keep(); this.v = [...this.start]; this.n = Array(81).fill(0)
  }
  undo() {
    const p = this.past[this.past.length - 1]
    if (this.locked) return true
    if (!p) return false
    this.v = p.v; this.n = p.n; this.past = this.past.slice(0, -1)
    return true
  }
  label(i: number) {
    const small = digitsOf(this.n[i]).join(' ')
    return `Row ${Math.floor(i / 9) + 1}, column ${(i % 9) + 1}, ${this.v[i] || (small ? `pencilled ${small}` : 'empty')}`
  }
  /** Keys for the whole board side, not only a focused cell */
  key(e: KeyboardEvent) {
    if (e.altKey || e.metaKey) return
    const held = e.ctrlKey || e.shiftKey, code = /^(?:Digit|Numpad)(\d)$/.exec(e.code)
    const d = held && code ? code[1] : /^\d$/.test(e.key) ? e.key : ''
    const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (d === '0' && e.ctrlKey) return // Leaves the browser's zoom reset alone
    if (d && d !== '0' && held) this.small(+d)
    else if (d === '0' || e.key === 'Backspace' || e.key === 'Delete') this.erase()
    else if (d) this.put(+d)
    else if (step) { // Also with Ctrl or Shift held, so you can pencil and move without letting go
      const to = this.sel + step, side = Math.abs(step) === 1
      if (to >= 0 && to < 81 && (!side || Math.floor(to / 9) === Math.floor(this.sel / 9))) {
        this.sel = to
        ;(e.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-i="${to}"]`)?.focus()
      }
    } else return
    e.preventDefault()
  }
}
