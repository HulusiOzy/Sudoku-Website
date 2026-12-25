<script lang="ts">
  import { colOf, rowOf } from './sudoku'
  /** Lights up a cell's row, and its column too with `both`. They fade in softly, or with `slide` sweep across the board. */
  let { cell, both, slide = false }: { cell: number; both: boolean; slide?: boolean } = $props()
</script>

<div class={['beams', { slide }]} aria-hidden="true">
  <div class="across" style:top="{rowOf(cell) * 100 / 9}%"></div>
  {#if both}<div class="down" style:left="{colOf(cell) * 100 / 9}%"></div>{/if}
</div>

<style>
  /* See-through, so nothing under them is hidden */
  .beams { position: absolute; inset: 2px; pointer-events: none; }
  .beams > div { position: absolute; background: rgb(255 214 64 / 0.25); animation: fade 0.2s ease-out; }
  .across { left: 0; width: 100%; height: calc(100% / 9); transform-origin: left; }
  .down { top: 0; height: 100%; width: calc(100% / 9); transform-origin: top; }
  .slide > div { background: rgb(255 214 64 / 0.3); box-shadow: inset 0 0 0 2px #e2b714; border-radius: 3px; }
  .slide > .across { animation: across 0.35s ease-out; }
  .slide > .down { animation: down 0.35s ease-out; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes across { from { transform: scaleX(0); } }
  @keyframes down { from { transform: scaleY(0); } }
  @media (prefers-reduced-motion: reduce) { .beams > div { animation: none; } }
</style>
