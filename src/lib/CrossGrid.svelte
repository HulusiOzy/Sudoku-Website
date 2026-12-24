<script lang="ts">
  import type { Cross } from './cross.svelte'
  import { mark, unmark, type Found } from './find'
  import { CELLS, DIGITS, bit, digitsOf, parse, rowOf, colOf, type Position } from './sudoku'
  import Tool from './Tool.svelte'
  let { board, cross, answer, onchange, onempty }: {
    board: Position; cross: Cross
    /** Shown instead of the player's own marks */
    answer?: Found
    onchange: () => void; onempty: () => void
  } = $props()
  const values = $derived(parse(board.position))
  const givens = $derived(parse(board.puzzle))
  const shape = $derived(new Set(answer?.shape))
  const cells = $derived(new Set(answer?.shape.map((m) => unmark(m)[0])))
  const out = $derived(answer ? answer.out : cross.out)
</script>

<div>
  <div class="board">
    {#each CELLS as i}
      <div class={{ given: givens[i], lit: cells.has(i) || (!answer && cross.lit > 0 && values[i] === cross.lit) }}>
        {#if values[i]}{values[i]}{:else}
          <div class="small">
            {#each digitsOf(board.before[i]) as d}
              <button class={{ gone: out.includes(mark(i, d)), on: !answer && cross.lit === d, ring: shape.has(mark(i, d)) }} disabled={!!answer}
                style:grid-area="{Math.floor((d - 1) / 3) + 1} / {((d - 1) % 3) + 1}"
                aria-label="Cross out {d} in row {rowOf(i) + 1}, column {colOf(i) + 1}" aria-pressed={out.includes(mark(i, d))}
                onclick={() => { cross.flip(mark(i, d)); onchange() }}>
                {d}
                {#if shape.has(mark(i, d))}<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M21 5C14 1 4 5 3.5 14C3 23 11 28 18 26.5C26 25 28.5 16 26 10C24 5.5 18 3 12 4.5" stroke="#0a4ea3" stroke-width="2" /></svg>{/if}
                {#if out.includes(mark(i, d))}<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M6 24C12 18 17 12 25 6" stroke="#c2200a" stroke-width="2.6" /></svg>{/if}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/each}
  </div>
  {#if !answer}
    <div class="keys">
      {#each DIGITS as d}
        <button class={['quiet', { on: cross.lit === d }]} aria-pressed={cross.lit === d} onclick={() => (cross.lit = cross.lit === d ? 0 : d)}>{d}</button>
      {/each}
    </div>
    <div class="tools">
      <Tool icon="undo" label="Undo" onclick={() => { if (cross.undo()) onchange(); else onempty() }} />
      <Tool icon="erase" label="Clear" onclick={() => { cross.clear(); onchange() }} />
    </div>
  {/if}
</div>

<style>
  .small button { border: 0; background: none; color: inherit; font-size: inherit; }
  .small button:hover:not(:disabled) { background: var(--sand); }
  .small button:disabled { cursor: default; }
  .small .on { background: #cfe0f4; color: var(--blue); font-weight: 700; }
  .small .ring { color: var(--ink); font-weight: 700; }
  .small .gone { color: var(--red); }
  svg { position: absolute; width: min(27px, 150%); aspect-ratio: 1; left: 50%; top: 50%; translate: -50% -50%; pointer-events: none; fill: none; stroke-linecap: round; }
  .keys .on { background: var(--lit); color: var(--blue); }
</style>
