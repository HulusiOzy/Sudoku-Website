import type { Fill } from './fill.svelte'
import type { Mark } from './find'
import { nextMove, type Move } from './hints'
import { loadSolver } from './solver'

/** One puzzle's hints. Each press gives a bit more: the pattern, its row, its column, then all of it. */
export class Hint {
  move = $state.raw<Move | null>(null)
  /** 0 nothing, 1 pattern, 2 row, 3 column, 4 everything */
  stage = $state(0)
  msg = $state('')
  busy = $state(false)
  /** What earlier hints crossed out, so they don't come round again */
  private known = new Set<Mark>()
  private fill: Fill
  private solution: string
  constructor(fill: Fill, solution: string) { this.fill = fill; this.solution = solution }

  async ask() {
    if (this.busy) return
    // Nothing new to say until the number on show has been dealt with
    if (this.stage === 4 && this.move?.kind !== 'out') return
    this.msg = ''
    if (this.move && this.stage < 4) { this.stage++; if (this.stage === 4) this.remember(); return }
    this.busy = true
    try {
      const solve = await loadSolver()
      const { v, n, start } = this.fill
      this.move = nextMove(solve, [...v], this.solution, [...n], this.known, start)
      this.stage = this.move ? 1 : 0
      if (!this.move) this.msg = 'There’s nothing left to find.'
    } catch {
      this.move = null; this.stage = 0; this.msg = 'Hints couldn’t load. Try again in a moment.'
    }
    this.busy = false
  }
  close() { this.move = null; this.stage = 0; this.msg = '' }
  private remember() { this.move!.out.forEach((m) => this.known.add(m)) }
}
