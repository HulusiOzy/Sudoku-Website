<script lang="ts">
  import { CELLS } from './sudoku'
  /** A thumbnail of a board: printed numbers are dark squares, the player's are blue */
  let { puzzle, cells }: { puzzle: string; cells: string } = $props()
  const at = (i: number) => (i % 9) * 10 + Math.floor((i % 9) / 3) * 2 + 2
  const down = (i: number) => Math.floor(i / 9) * 10 + Math.floor(i / 27) * 2 + 2
</script>

<svg viewBox="0 0 97 97" aria-hidden="true">
  <rect x="0.5" y="0.5" width="96" height="96" fill="#fff" stroke="var(--ink)" />
  <path d="M32.5 0V97M64.5 0V97M0 32.5H97M0 64.5H97" stroke="var(--ink)" fill="none" />
  {#each CELLS as i}{#if cells[i] !== '.'}<rect x={at(i) + 0.5} y={down(i) + 0.5} width="7" height="7" fill={puzzle[i] !== '.' ? 'var(--ink)' : 'var(--blue)'} />{/if}{/each}
</svg>

<style>svg { display: block; width: 100%; }</style>
