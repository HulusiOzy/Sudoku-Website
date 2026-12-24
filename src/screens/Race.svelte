<script lang="ts">
  import { fetchPuzzle } from '../lib/api'
  import { Fill } from '../lib/fill.svelte'
  import Grid from '../lib/Grid.svelte'
  import Header from '../lib/Header.svelte'
  import Notes from '../lib/Notes.svelte'
  import { puzzleFor } from '../lib/puzzles'
  import { clock, count, levelName, type Level } from '../lib/sudoku'
  let { level }: { level: Level } = $props()

  // svelte-ignore state_referenced_locally
  const initialGame = puzzleFor(level)
  let game = $state.raw(initialGame)
  let fill = $state.raw(new Fill(initialGame.puzzle))
  const cells = $derived(81 - count(game.puzzle))
  $effect(() => {
    let cancelled = false
    fetchPuzzle(level).then((live) => {
      if (!cancelled && !fill.past.length) {
        game = live
        fill = new Fill(live.puzzle)
      }
    })
    return () => { cancelled = true }
  })
  let secs = $state(0)
  /* Pretend opponents until the server sends real ones */
  let others = $state([87, 1530, 412, 903, 266, 74, 618].map((n, i) => ({ name: `Guest ${n}`, n: 0, pace: 0.05 + ((i * 37) % 11) / 90 })))
  let place = $state(0)
  const done = $derived(fill.text === game.solution)
  $effect(() => {
    if (done) { place = 1 + others.filter((o) => o.n >= cells).length; return }
    const h = setInterval(() => {
      secs++
      for (const o of others) if (o.n < cells && Math.random() < o.pace) o.n++
    }, 1000)
    return () => clearInterval(h)
  })
  const table = $derived([{ name: 'You', n: fill.mine }, ...others].sort((a, b) => b.n - a.n))
</script>

<Header title="{levelName(level)} race" help={false} />
<div class="cols">
  <main class="board-side"><Grid {fill} /></main>
  <aside class="words">
    <div class="head"><h1>{levelName(level)} race</h1><span>{clock(secs)}</span></div>
    {#if done}<p class="end" aria-live="polite">{place === 1 ? 'You won' : `You came ${place}${['th', 'st', 'nd', 'rd'][place] ?? 'th'}`}, in {clock(secs)}.</p>
    {:else if fill.full}<p class="end" aria-live="polite">Every cell is full, but something’s wrong.</p>{/if}
    <table class="t">
      <thead><tr><th scope="col" style="width: 18%">Place</th><th scope="col">Who</th><th scope="col" style="width: 34%">Filled in</th></tr></thead>
      <tbody>{#each table as r, i (r.name)}<tr class={{ you: r.name === 'You' }}><td>{i + 1}</td><td>{r.name}</td><td>{r.n} of {cells}</td></tr>{/each}</tbody>
    </table>
    <Notes height={311} />
    <p class="after"><a href="#/">Leave the race</a></p>
  </aside>
</div>

<style>
  .head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px; font-variant-numeric: tabular-nums; }
  .end { margin-bottom: 10px; font-weight: 700; }
  .t { margin-bottom: 16px; font-variant-numeric: tabular-nums; }
  .after { margin-top: 16px; }
</style>
