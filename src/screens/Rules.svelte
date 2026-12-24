<script lang="ts">
  import Header from '../lib/Header.svelte'
  import { CELLS, boxOf, parse, positions, rowOf } from '../lib/sudoku'
  const values = parse(positions.find((p) => p.id === 18)!.position)
</script>

<Header title="How to play" help={false} />
<div class="cols">
  <main>
    <h1>How to play</h1>
    <p>Fill the empty cells so that every row, every column and every 3 by 3 box has the numbers 1 to 9, once each. That’s the only rule.</p>
    <h2>On the board</h2>
    <table class="t">
      <thead><tr><th scope="col" style="width: 40%">To do this</th><th scope="col">Do that</th></tr></thead>
      <tbody>
        <tr><th scope="row">Put in a number</th><td>Click a cell, then a number, or type it</td></tr>
        <tr><th scope="row">Move around</th><td>Arrow keys</td></tr>
        <tr><th scope="row">Clear a cell</th><td>Erase, or Backspace</td></tr>
        <tr><th scope="row">Write a small number</th><td>Turn on Pencil first</td></tr>
        <tr><th scope="row">Keep a note</th><td>Click the box beside the board and type. Markdown works.</td></tr>
      </tbody>
    </table>
    <h2>Practising a pattern</h2>
    <p>Pick a pattern from <a href="#/patterns">the list</a>. You get a board where it’s there to be found, and you cross out the small numbers it rules out. You can also play the same puzzle from the start and meet the pattern on the way. New puzzle gives you another board with the same pattern.</p>
    <h2>Racing</h2>
    <p>Up to 8 people get the same puzzle. A race starts when 8 are in, or when its 5 minutes run out. The first correct grid wins. You don’t need an account.</p>
  </main>
  <aside>
    <div class="board" role="img" aria-label="A part-filled board with a complete row and a complete box shaded">
      {#each CELLS as i}<div class={{ row: rowOf(i) === 4, box: boxOf(i) === 4 }}>{values[i] || ''}</div>{/each}
    </div>
    <p>The yellow row has every number once. So does the blue box.</p>
  </aside>
</div>

<style>
  main { flex: 1 1 460px; max-width: 620px; min-width: 0; }
  h1 { margin-bottom: 10px; } h2 { margin-bottom: 6px; } main p { margin-bottom: 20px; }
  .t { margin-bottom: 22px; } .t th, .t td { padding: 4px 10px; }
  aside { flex: 0 1 400px; min-width: 280px; }
  aside p { margin-top: 10px; font-size: 13px; line-height: 20px; }
  .board > div { color: var(--ink); }
  .board > .row { background: var(--sand); }
  .board > .box { background: #cfe0f4; }
</style>
