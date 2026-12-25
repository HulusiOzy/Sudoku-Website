/** The generator's own solver, as WebAssembly. Built from Sudoku-Generator with `npm run solver`. */
interface Exports { memory: WebAssembly.Memory; __wasm_call_ctors?: () => void; blood_alloc(n: number, align: number): number; next_hint(g: number, gn: number, c: number, cn: number): number }

export async function openSolver(bytes: BufferSource) {
  const { instance } = await WebAssembly.instantiate(bytes, {})
  const e = instance.exports as unknown as Exports
  e.__wasm_call_ctors?.()
  const grid = e.blood_alloc(81, 16) >>> 0, cands = e.blood_alloc(162, 16) >>> 0
  /** The easiest next move, and the small numbers left after it */
  return (v: number[], before: number[]): { id: number; after: number[] } | null => {
    new Uint8Array(e.memory.buffer, grid, 81).set(v)
    new Uint16Array(e.memory.buffer, cands, 81).set(before)
    const id = e.next_hint(grid, 81, cands, 81)
    return id < 0 ? null : { id, after: [...new Uint16Array(e.memory.buffer, cands, 81)] }
  }
}
export type Solver = Awaited<ReturnType<typeof openSolver>>

let ready: Promise<Solver> | null = null
export function loadSolver() {
  ready ??= fetch('/solver.wasm').then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer() }).then(openSolver)
  ready.catch(() => { ready = null })
  return ready
}
