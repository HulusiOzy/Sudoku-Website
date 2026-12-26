import { parse, type Position } from './sudoku'

/** The generator's own solver, as WebAssembly. Built from Sudoku-Generator with `npm run solver`. */
interface Exports {
  memory: WebAssembly.Memory
  __wasm_call_ctors?: () => void
  blood_alloc(n: number, align: number): number
  next_hint(g: number, gn: number, c: number, cn: number): number
  snapshot_for?(p: number, pn: number, target: number, pos: number, posn: number, sol: number, soln: number, bef: number, befn: number, aft: number, aftn: number): number
}

export interface Solver {
  (v: number[], before: number[]): { id: number; after: number[] } | null
  snapshot(puzzle: string, targetId: number): Position | null
}

const toGrid = (arr: Uint8Array) => [...arr].map((x) => (x ? String(x) : '.')).join('')

export async function openSolver(bytes: BufferSource): Promise<Solver> {
  const { instance } = await WebAssembly.instantiate(bytes, {})
  const e = instance.exports as unknown as Exports
  e.__wasm_call_ctors?.()
  const grid = e.blood_alloc(81, 16) >>> 0
  const cands = e.blood_alloc(162, 16) >>> 0
  const outPos = e.blood_alloc(81, 16) >>> 0
  const outSol = e.blood_alloc(81, 16) >>> 0
  const outBef = e.blood_alloc(162, 16) >>> 0
  const outAft = e.blood_alloc(162, 16) >>> 0

  /** The easiest next move, and the small numbers left after it */
  const step = ((v: number[], before: number[]): { id: number; after: number[] } | null => {
    new Uint8Array(e.memory.buffer, grid, 81).set(v)
    new Uint16Array(e.memory.buffer, cands, 81).set(before)
    const id = e.next_hint(grid, 81, cands, 81)
    return id < 0 ? null : { id, after: [...new Uint16Array(e.memory.buffer, cands, 81)] }
  }) as Solver

  /** Reconstruct a practice Position from an 81-byte puzzle + target technique ID (<2 ms). */
  step.snapshot = (puzzle: string, targetId: number): Position | null => {
    if (!e.snapshot_for || puzzle.length !== 81) return null
    new Uint8Array(e.memory.buffer, grid, 81).set(parse(puzzle))
    const ok = e.snapshot_for(grid, 81, targetId, outPos, 81, outSol, 81, outBef, 81, outAft, 81)
    if (ok !== 1) return null
    return {
      id: targetId,
      puzzle,
      position: toGrid(new Uint8Array(e.memory.buffer, outPos, 81)),
      solution: toGrid(new Uint8Array(e.memory.buffer, outSol, 81)),
      before: [...new Uint16Array(e.memory.buffer, outBef, 81)],
      after: [...new Uint16Array(e.memory.buffer, outAft, 81)],
    }
  }

  return step
}

let ready: Promise<Solver> | null = null
export function loadSolver() {
  ready ??= fetch('/solver.wasm').then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer() }).then(openSolver)
  ready.catch(() => { ready = null })
  return ready
}
