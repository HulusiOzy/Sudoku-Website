import type { Mark } from './find'

/** Small numbers being crossed out, with undo and one number lit up. */
export class Cross {
  out = $state.raw<Mark[]>([])
  lit = $state(0)
  past = $state.raw<Mark[][]>([])

  flip(m: Mark) {
    this.past = [...this.past, this.out]
    this.out = this.out.includes(m) ? this.out.filter((x) => x !== m) : [...this.out, m]
  }
  clear() {
    if (this.out.length) { this.past = [...this.past, this.out]; this.out = [] }
  }
  undo() {
    if (!this.past.length) return false
    this.out = this.past[this.past.length - 1]
    this.past = this.past.slice(0, -1)
    return true
  }
}
