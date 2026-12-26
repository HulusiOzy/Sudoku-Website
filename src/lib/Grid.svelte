<script lang="ts">
  import { untrack } from 'svelte'
  import Beams from './Beams.svelte'
  import { burst } from './confetti'
  import type { Fill } from './fill.svelte'
  import Links from './Links.svelte'
  import { mark } from './find'
  import type { Hint } from './hint.svelte'
  import { prefs } from './prefs.svelte'
  import { CELLS, DIGITS, bit } from './sudoku'
  import Tool from './Tool.svelte'
  /** `onempty` runs when Undo has nothing left to take back on this board.
      With a `solution`, there's confetti when the whole board is right. Tournaments don't have one.
      `check` also turns wrong numbers red as they go in, for the practice pages.
      `hint` adds the Hint button; practice pages have their own and just light up a row and column with `beam`. */
  let { fill, solution, check = false, onempty, hint, beam }: { fill: Fill; solution?: string; check?: boolean; onempty?: () => void; hint?: Hint; beam?: { cell: number; both: boolean } } = $props()
  /** What the hint has on show, once it gets that far */
  const move = $derived(hint?.stage ? hint.move : null)
  const all = $derived(hint?.stage === 4 ? move : null)
  const tone = (i: number) => (!all ? '' : all.green.includes(i) ? 'h-green' : all.yellow.includes(i) ? 'h-yellow' : all.pic?.pink?.includes(i) ? 'h-pink' : all.pic?.red?.includes(i) ? 'h-red' : all.blue.includes(i) ? 'h-blue' : all.tint.includes(i) ? 'h-tint' : 'h-rest')
  const small = (i: number) => (fill.v[i] ? 0 : (all?.small[i] ?? fill.n[i]))
  const wrong = (i: number) => check && !!solution && !!fill.v[i] && !fill.start[i] && fill.v[i] !== Number(solution[i])
  let board: HTMLElement
  let seen = untrack(() => fill.last)
  $effect(() => {
    const last = fill.last
    if (last === seen) return
    seen = last
    if (last && solution && untrack(() => fill.text) === solution) burst(board)
  })
  const left = $derived(DIGITS.map((d) => 9 - fill.v.filter((v) => v === d).length))
  const litNum = $derived(all || !prefs.highlight ? 0 : fill.v[fill.sel] || 0)
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div onkeydown={(e) => fill.key(e)}>
  <div class="hold">
  <div class={['board', { fade: all }]} bind:this={board}>
    {#each CELLS as i}
      <button data-i={i} class={[tone(i), { given: fill.givens[i], lit: fill.sel === i, same: litNum > 0 && fill.sel !== i && fill.v[i] === litNum, wrong: wrong(i) }]} aria-label={fill.label(i) + (wrong(i) ? ', wrong' : '')}
        onclick={(e) => { e.currentTarget.focus(); fill.sel = i }}>
        {#if all?.put?.i === i && !fill.v[i]}<b class="h-put">{all.put.d}</b>
        {:else if all?.pic?.trial?.[i]}<b class="trial">{all.pic.trial[i].d}<sup>{all.pic.trial[i].n}</sup></b>
        {:else if small(i)}
          <span class="small">{#each DIGITS as d}<span class={{ 'h-key': all?.key.includes(mark(i, d)), 'h-out': all?.out.includes(mark(i, d)), 'same-note': litNum > 0 && litNum === d && !!(small(i) & bit(d)) }}>{small(i) & bit(d) ? d : ''}</span>{/each}</span>
        {:else}{fill.v[i] || ''}{/if}
      </button>
    {/each}
  </div>
  {#if move && (hint!.stage === 2 || hint!.stage === 3)}<Beams cell={move.cell} both={hint!.stage === 3} />
  {:else if beam}<Beams {...beam} slide />
  {:else if all?.pic && (all.pic.links.length || all.pic.dots)}<Links links={all.pic.links} dots={all.pic.dots} />{/if}
  </div>
  <div class="keys">
    {#each DIGITS as d}
      <button class="quiet" style:font-size={fill.pencil ? '17px' : undefined} style:color={left[d - 1] <= 0 ? '#8a8a8a' : undefined} onclick={() => fill.put(d)}>{d}</button>
    {/each}
  </div>
  <div class="tools">
    <Tool icon="undo" label="Undo" onclick={() => { if (!fill.undo()) onempty?.() }} />
    <Tool icon="erase" label="Erase" onclick={() => fill.erase()} />
    <Tool icon="reset" label="Reset" onclick={() => fill.reset()} />
    <Tool icon="pencil" label="Pencil" pressed={fill.pencil} onclick={() => (fill.pencil = !fill.pencil)} />
    {#if hint}<Tool icon="hint" label="Hint" onclick={() => hint.ask()} />{/if}
  </div>
</div>

<style>
  .hold { position: relative; }
  /* Everything: the cells that matter in the same colours as the lessons, the rest faded back */
  /* Only for hints, so picking a cell and typing stay instant */
  .board.fade > button { transition: background-color 0.25s, color 0.25s; }
  .board > .h-rest { color: #a9b4c4; }
  .board > .h-rest.given { color: #a3a3a3; }
  .board > .h-rest :global(.small) { opacity: 0.35; }
  .board > .h-tint { background: var(--band); }
  .board > .h-yellow { background: #ffe27a; }
  .board > .h-blue { background: #bcd7f7; }
  .board > .h-pink { background: #f6cfe3; }
  .board > .h-red { background: #f8cfc7; }
  .trial { position: relative; color: var(--blue); }
  .trial sup { position: absolute; left: 115%; top: -0.5em; font-size: 0.4em; font-weight: 400; color: var(--soft); }
  .board > .h-green { background: #b9e3b4; }
  .h-key, .h-out { font-size: 1.35em; font-weight: 700; }
  .h-key { color: var(--ink); }
  .h-out { color: var(--red); }
  .h-out::after { content: ''; position: absolute; width: 1.1em; border-top: 2px solid var(--red); transform: rotate(-35deg); }
  .board > .same { background: #dce8f6; }
  .small .same-note { background: #cfe0f4; color: var(--blue); font-weight: 700; border-radius: 2px; }
  @media (prefers-reduced-motion: reduce) { .board.fade > button { transition: none; } }
</style>
