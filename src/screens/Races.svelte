<script lang="ts">
  import Header from '../lib/Header.svelte'
  import HowRacing from '../lib/HowRacing.svelte'
  import { people, races } from '../lib/races.svelte'
  import { clock, levelName } from '../lib/sudoku'
</script>

<Header title="Races" />
<div class="cols">
  <main>
    <h1>Races</h1>
    <p>Each one starts when 8 people are in, or when its time runs out.</p>
    <table class="t">
      <thead><tr><th scope="col" style="width: 20%">Level</th><th scope="col" style="width: 20%">People</th><th scope="col">Starts</th><th scope="col" style="width: 18%">Join</th></tr></thead>
      <tbody>
        {#each races as r}
          <tr><th scope="row">{levelName(r.level)}</th><td>{people(r)} of 8</td><td>{people(r) ? `in ${clock(r.left)}` : 'when someone joins'}</td><td><a href="#/race/{r.level}" aria-label="Join the {r.level} race">Join</a></td></tr>
        {/each}
      </tbody>
    </table>
  </main>
  <aside><HowRacing /></aside>
</div>

<style>
  main { flex: 1 1 460px; max-width: 600px; min-width: 0; }
  p { margin: 4px 0 14px; }
  aside { flex: 1 1 320px; max-width: 460px; }
  .t { font-variant-numeric: tabular-nums; }
</style>
