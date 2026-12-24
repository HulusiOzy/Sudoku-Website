<script lang="ts">
  import type { Fill } from './fill.svelte'
  import { CELLS, DIGITS, bit } from './sudoku'
  import Tool from './Tool.svelte'
  /** `onempty` runs when Undo has nothing left to take back on this board */
  let { fill, onempty }: { fill: Fill; onempty?: () => void } = $props()
  const left = $derived(DIGITS.map((d) => 9 - fill.v.filter((v) => v === d).length))
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div onkeydown={(e) => fill.key(e)}>
  <div class="board">
    {#each CELLS as i}
      <button data-i={i} class={{ given: fill.givens[i], lit: fill.sel === i }} aria-label={fill.label(i)}
        onclick={(e) => { e.currentTarget.focus(); fill.sel = i }}>
        {#if !fill.v[i] && fill.n[i]}
          <span class="small">{#each DIGITS as d}<span>{fill.n[i] & bit(d) ? d : ''}</span>{/each}</span>
        {:else}{fill.v[i] || ''}{/if}
      </button>
    {/each}
  </div>
  <div class="keys">
    {#each DIGITS as d}
      <button class="quiet" style:font-size={fill.pencil ? '17px' : undefined} style:color={left[d - 1] <= 0 ? '#8a8a8a' : undefined} onclick={() => fill.put(d)}>{d}</button>
    {/each}
  </div>
  <div class="tools">
    <Tool icon="undo" label="Undo" onclick={() => { if (!fill.undo()) onempty?.() }} />
    <Tool icon="erase" label="Erase" onclick={() => fill.erase()} />
    <Tool icon="pencil" label="Pencil" pressed={fill.pencil} onclick={() => (fill.pencil = !fill.pencil)} />
  </div>
</div>
