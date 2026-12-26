<script lang="ts">
  import Header from '../lib/Header.svelte'
  import { CELLS, boxOf, parse, positions, rowOf } from '../lib/sudoku'
  const values = parse(positions.find((p) => p.id === 18)!.position)
</script>

<Header title="How to play" help={false} />
<div class="cols">
  <main>
    <h1>How to play</h1>
    <p>Fill the empty cells so that every row, every column and every 3 by 3 box has the numbers 1 to 9, once each.</p>
    <h2>On the board</h2>
    <table class="t">
      <thead><tr><th scope="col" style="width: 40%">Action</th><th scope="col">How</th></tr></thead>
      <tbody>
        <tr><th scope="row">Put in a number</th><td>Pick a cell, then a number</td></tr>
        <tr><th scope="row">Move around</th><td>Click or tap a cell, or use the arrow keys</td></tr>
        <tr><th scope="row">Clear a cell</th><td>Erase, or Backspace</td></tr>
        <tr><th scope="row">Write a small number</th><td>Turn on Pencil</td></tr>
        <tr><th scope="row">Keep a note</th><td>Type in the Notes box. Markdown works.</td></tr>
      </tbody>
    </table>
    <h2>Practising a pattern</h2>
    <p>Pick one from <a href="#/patterns">the list</a> and you get a board with that pattern on it. Cross out the small numbers it rules out, then check your answer. Turn on “From the start” to play the whole puzzle instead.</p>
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
