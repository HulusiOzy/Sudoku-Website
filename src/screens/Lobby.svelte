<script lang="ts">
  import { onDestroy } from 'svelte'
  import Header from '../lib/Header.svelte'
  import HowRacing from '../lib/HowRacing.svelte'
  import { begin, join, leave, people, raceFor, races, seats } from '../lib/races.svelte'
  import { clock, levelName, type Level } from '../lib/sudoku'
  let { level }: { level: Level } = $props()
  // svelte-ignore state_referenced_locally
  join(level)
  onDestroy(() => leave(level))
  const r = $derived(raceFor(level))
</script>

<Header title="{levelName(level)} race" up={{ title: 'Races', href: '#/races' }} />
<div class="cols">
  <main>
    <h1>{levelName(level)} race, starts in {clock(r.left)}</h1>
    <p class="sub">It starts sooner if all 8 seats fill up.</p>
    <table class="t">
      <thead><tr><th scope="col" style="width: 20%">Seat</th><th scope="col">Who</th></tr></thead>
      <tbody>{#each seats(r) as who, i}<tr class={{ you: who === 'You', free: !who }}><th scope="row">{i + 1}</th><td>{who ?? 'free'}</td></tr>{/each}</tbody>
    </table>
    <p class="after"><a href="#/races">Leave</a><a href="#/race/{level}/play" onclick={() => begin(level)}>Skip the wait</a></p>
  </main>
  <aside>
    <HowRacing />
    <h2>Other races</h2>
    <table class="t">
      <thead><tr><th scope="col">Level</th><th scope="col">People</th><th scope="col">Starts</th></tr></thead>
      <tbody>{#each races.filter((x) => x.level !== level) as x}<tr><th scope="row"><a href="#/race/{x.level}">{levelName(x.level)}</a></th><td>{people(x)} of 8</td><td>{people(x) ? `in ${clock(x.left)}` : 'when someone joins'}</td></tr>{/each}</tbody>
    </table>
  </aside>
</div>

<style>
  main { flex: 1 1 460px; max-width: 600px; min-width: 0; }
  h1 { margin-bottom: 6px; font-variant-numeric: tabular-nums; } h2 { margin-bottom: 6px; }
  .sub { margin-bottom: 14px; }
  .after { margin-top: 16px; display: flex; gap: 20px; }
  aside { flex: 1 1 320px; max-width: 460px; }
  .t { font-variant-numeric: tabular-nums; }
</style>
