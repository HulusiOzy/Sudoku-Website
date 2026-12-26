<script lang="ts">
  import { CELLS } from './sudoku'
  /** A thumbnail of a board: printed numbers are dark squares (or digits when `numbers` is set), the player's are blue */
  let { puzzle, cells, numbers = false }: { puzzle: string; cells: string; numbers?: boolean } = $props()
  const at = (i: number) => (i % 9) * 10 + Math.floor((i % 9) / 3) * 2 + 2
  const down = (i: number) => Math.floor(i / 9) * 10 + Math.floor(i / 27) * 2 + 2
  const hasDigits = $derived(numbers && /[1-9]/.test(puzzle))
</script>

{#if hasDigits}
  <svg viewBox="0 0 108 108" aria-hidden="true">
    <rect x="0.75" y="0.75" width="106.5" height="106.5" fill="#fff" stroke="var(--ink)" stroke-width="1.5" />
    <path d="M12 0V108M24 0V108M48 0V108M60 0V108M84 0V108M96 0V108M0 12H108M0 24H108M0 48H108M0 60H108M0 84H108M0 96H108" stroke="#ccc" stroke-width="0.6" fill="none" />
    <path d="M36 0V108M72 0V108M0 36H108M0 72H108" stroke="var(--ink)" stroke-width="1.3" fill="none" />
    {#each CELLS as i}
      {#if puzzle[i] >= '1' && puzzle[i] <= '9'}
        <text x={(i % 9) * 12 + 6} y={Math.floor(i / 9) * 12 + 6.4} text-anchor="middle" dominant-baseline="central">{puzzle[i]}</text>
      {/if}
    {/each}
  </svg>
{:else}
  <svg viewBox="0 0 97 97" aria-hidden="true">
    <rect x="0.5" y="0.5" width="96" height="96" fill="#fff" stroke="var(--ink)" />
    <path d="M32.5 0V97M64.5 0V97M0 32.5H97M0 64.5H97" stroke="var(--ink)" fill="none" />
    {#each CELLS as i}{#if cells[i] !== '.'}<rect x={at(i) + 0.5} y={down(i) + 0.5} width="7" height="7" fill={puzzle[i] !== '.' ? 'var(--ink)' : 'var(--blue)'} />{/if}{/each}
  </svg>
{/if}

<style>
  svg { display: block; width: 100%; }
  text { font-size: 8.5px; font-weight: 700; fill: var(--ink); }
</style>
