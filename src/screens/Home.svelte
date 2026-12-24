<script lang="ts">
  import { fetchToday } from '../lib/api'
  import { nextAt, patternOfTheDay, progress, type Today } from '../lib/daily'
  import Mini from '../lib/Mini.svelte'
  import { patterns, wording } from '../lib/patterns'
  import { LEVELS, clock } from '../lib/sudoku'
  const p = patternOfTheDay()
  let today = $state.raw<Today | null>(null)
  const dailies = $derived(today ? LEVELS.map((l) => ({ ...l, puzzle: today!.puzzles[l.id].puzzle, ...progress(today!, l.id) })) : [])
  $effect(() => {
    let cancelled = false
    fetchToday().then((t) => { if (!cancelled) today = t })
    return () => { cancelled = true }
  })
</script>

<svelte:head><title>Sudoku</title></svelte:head>

<div class="home">
  <main>
    <h1>Sudoku</h1>
    <p class="first">Play on your own, or practise one pattern at a time. There’s nothing to sign up for.</p>

    <ul class="places">
      <li>
        <h2><a href="#/play">Play a puzzle</a></h2>
        <p>On your own, with room for notes beside the board.</p>
        <p class="jump">{#each LEVELS as l}<a href="#/play/{l.id}">{l.name}</a>{/each}</p>
      </li>
      <li>
        <h2><a href="#/patterns">Practise a pattern</a></h2>
        <p>{patterns.length} patterns, from naked singles to inference chains, with boards to find them on.</p>
      </li>
      <li>
        <h2><a href="#/tournaments">Tournaments</a></h2>
        <p>Up to 8 people, same puzzle. Join the hourly one, or make a custom one and send the link.</p>
      </li>
      <li>
        <h2><a href="#/rules">How to play</a></h2>
        <p>The rules, and how the board works.</p>
      </li>
    </ul>

    <section>
      <h2>Pattern of the day: {wording(p).noun}</h2>
      <p>{p.what} <a href="#/pattern/{p.slug}">Find one</a></p>
    </section>
  </main>

  <aside>
    <section class="box">
      <h2>Daily puzzles</h2>
      <div class="in">
        <p class="date">{today?.date ?? 'Loading…'}</p>
        <ul>
          {#each dailies as d}
            <li>
              <a href="#/daily/{d.id}">
                <Mini puzzle={d.puzzle} cells={d.cells} />
                <span><strong>{d.name}</strong><small>{d.solved ? `Solved in ${clock(d.secs)}` : d.mine ? `${d.left} to go` : 'Not started'}</small></span>
              </a>
            </li>
          {/each}
        </ul>
        {#if today}<p class="foot">{dailies.every((d) => d.solved) ? 'That’s all three. ' : ''}New ones at {nextAt()}.</p>{/if}
      </div>
    </section>
  </aside>
</div>

<style>
  .home { display: flex; flex-wrap: wrap; gap: 32px 72px; align-items: flex-start; max-width: 1040px; margin: 12px auto 0; }
  main { flex: 1 1 420px; min-width: 0; }
  aside { flex: 0 1 340px; min-width: min(100%, 300px); display: grid; gap: 20px; }
  h1 { font-size: 30px; line-height: 38px; }
  .first { margin: 6px 0 22px; max-width: 520px; }
  .places { margin: 0 0 28px; padding: 0; list-style: none; border-top: 1px solid var(--rule); }
  .places li { padding: 14px 0; border-bottom: 1px solid var(--hair); }
  .jump { display: flex; gap: 20px; margin-top: 4px; }
  main section { max-width: 560px; } main section h2 { margin-bottom: 4px; }

  .box { border: 1px solid var(--rule); }
  .box h2 { padding: 6px 14px; background: var(--sand); border-bottom: 1px solid var(--rule); font-size: 14px; line-height: 22px; }
  .in { padding: 14px; }
  aside ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
  aside li a { display: block; text-decoration: none; }
  aside li strong { display: block; margin-top: 6px; text-decoration: underline; }
  aside li small { display: block; font-size: 12px; line-height: 17px; color: var(--soft); font-variant-numeric: tabular-nums; }
  .date { margin-bottom: 10px; font-size: 13px; line-height: 20px; }
  .foot { margin-top: 12px; font-size: 13px; line-height: 20px; color: var(--soft); }
  @media (max-width: 480px) { aside { flex-basis: 100%; } }
</style>
