<script lang="ts">
  import Beams from './Beams.svelte'
  import type { Cross } from './cross.svelte'
  import { mark, unmark, type Found } from './find'
  import Links from './Links.svelte'
  import type { Picture } from './picture'
  import { CELLS, DIGITS, bit, digitsOf, parse, rowOf, colOf, type Position } from './sudoku'
  import Tool from './Tool.svelte'
  let { board, cross, answer, onchange, onempty, beam, pic, step = 0, shapeMarks = [] }: {
    board: Position; cross: Cross
    /** Shown instead of the player's own marks */
    answer?: Found
    onchange: () => void; onempty: () => void
    /** The row and column a hint is pointing at */
    beam?: { cell: number; both: boolean }
    /** The pattern's drawing, and how much of it to show: 1 its cells, 2 the lines too */
    pic?: Picture | null; step?: number
    /** The small numbers the pattern is made of */
    shapeMarks?: string[]
  } = $props()
  const values = $derived(parse(board.position))
  const givens = $derived(parse(board.puzzle))
  const stage = $derived(!pic ? 0 : answer ? 3 : step)
  const shape = $derived(new Set(pic ? [] : answer?.shape))
  const key = $derived(new Set(stage ? shapeMarks : []))
  const tone = (i: number) => (!stage ? '' : pic!.yellow.includes(i) ? 'yellow' : pic!.green.includes(i) ? 'green' : pic!.pink?.includes(i) ? 'pink' : stage > 1 && pic!.red?.includes(i) ? 'red' : stage === 3 && pic!.blue.includes(i) ? 'blue' : pic!.tint.includes(i) ? 'tint' : '')
  const cells = $derived(new Set(pic ? [] : answer?.shape.map((m) => unmark(m)[0])))
  const out = $derived(answer ? answer.out : cross.out)
  /** Crossed out, but it's the number that belongs in the cell. Red, like a wrong number on the other boards. */
  const wrong = (i: number, d: number) => !answer && out.includes(mark(i, d)) && Number(board.solution[i]) === d
</script>

<div>
  <div class="hold">
  <div class="board">
    {#each CELLS as i}
      <div class={[tone(i), { given: givens[i], lit: cells.has(i) || (!answer && cross.lit > 0 && values[i] === cross.lit) }]}>
        {#if values[i]}{values[i]}{:else if stage > 1 && pic!.trial?.[i]}<b class="trial">{pic!.trial[i].d}<sup>{pic!.trial[i].n}</sup></b>{:else}
          <div class="small">
            {#each digitsOf(board.before[i]) as d}
              <button class={{ gone: out.includes(mark(i, d)), wrong: wrong(i, d), shown: !!answer, on: !answer && cross.lit === d, ring: shape.has(mark(i, d)), key: key.has(mark(i, d)) }} disabled={!!answer}
                style:grid-area="{Math.floor((d - 1) / 3) + 1} / {((d - 1) % 3) + 1}"
                aria-label="Cross out {d} in row {rowOf(i) + 1}, column {colOf(i) + 1}{wrong(i, d) ? ', wrong' : ''}" aria-pressed={out.includes(mark(i, d))}
                onclick={() => { cross.flip(mark(i, d)); onchange() }}>
                {d}
                {#if shape.has(mark(i, d))}<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M21 5C14 1 4 5 3.5 14C3 23 11 28 18 26.5C26 25 28.5 16 26 10C24 5.5 18 3 12 4.5" stroke="#0a4ea3" stroke-width="2" /></svg>{/if}
                {#if out.includes(mark(i, d))}<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M6 24C12 18 17 12 25 6" stroke="currentColor" stroke-width="2.6" /></svg>{/if}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/each}
  </div>
  {#if stage >= 2 && (pic!.links.length || pic!.dots)}<Links links={pic!.links} dots={pic!.dots} draw={stage === 2} />
  {:else if beam}<Beams {...beam} slide />{/if}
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
  .hold { position: relative; }
  .board > div { transition: background-color 0.25s; }
  .board > .tint { background: var(--band); }
  .board > .yellow { background: #ffe27a; }
  .board > .green { background: #b9e3b4; }
  .board > .blue { background: #bcd7f7; }
  .board > .pink { background: #f6cfe3; }
  .board > .red { background: #f8cfc7; }
  .trial { position: relative; color: var(--blue); }
  .trial sup { position: absolute; left: 115%; top: -0.5em; font-size: 0.4em; font-weight: 400; color: var(--soft); }
  .small .key { color: var(--ink); font-weight: 700; }
  .small button { border: 0; background: none; color: inherit; font-size: inherit; }
  .small button:hover:not(:disabled) { background: var(--sand); }
  .small button:disabled { cursor: default; }
  .small .on { background: #cfe0f4; color: var(--blue); font-weight: 700; }
  .small .ring { color: var(--ink); font-weight: 700; }
  .small .gone { color: var(--blue); }
  .small .gone.shown, .small .wrong { color: var(--red); }
  .small .wrong { font-weight: 700; }
  svg { position: absolute; width: min(27px, 150%); aspect-ratio: 1; left: 50%; top: 50%; translate: -50% -50%; pointer-events: none; fill: none; stroke-linecap: round; }
  .keys .on { background: var(--lit); color: var(--blue); }
</style>
