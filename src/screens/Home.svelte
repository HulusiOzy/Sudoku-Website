<script lang="ts">
  import { fetchToday } from '../lib/api'
  import { nextAt, patternOfTheDay, progress, type Today } from '../lib/daily'
  import { lessonFor } from '../lib/lessons'
  import Live from '../lib/Live.svelte'
  import Mini from '../lib/Mini.svelte'
  import { patterns } from '../lib/patterns'
  import PlayerName from '../lib/PlayerName.svelte'
  import Settings from '../lib/Settings.svelte'
  import Story from '../lib/Story.svelte'
  import { LEVELS, clock } from '../lib/sudoku'
  const p = patternOfTheDay()
  const { lesson } = lessonFor(p.slug)
  let today = $state.raw<Today | null>(null)
  const dailies = $derived(today ? LEVELS.map((l) => ({ ...l, puzzle: today!.puzzles[l.id].puzzle, ...progress(today!, l.id) })) : [])
  $effect(() => {
    let cancelled = false
    fetchToday().then((t) => { if (!cancelled) today = t })
    return () => { cancelled = true }
  })
</script>

<svelte:head><title>Powerdoku</title></svelte:head>

<div class="topbar"><PlayerName /><Settings /></div>
<div class="home">
  <main>
    <h1>Powerdoku</h1>

    <ul class="places">
      <li>
        <h2><a href="#/play">Play a puzzle</a></h2>
        <p class="jump">{#each LEVELS as l}<a href="#/play/{l.id}">{l.name}</a>{/each}</p>
      </li>
      <li>
        <h2><a href="#/patterns">Practise a pattern</a></h2>
        <p>{patterns.length} solving patterns, each with a lesson and boards to try.</p>
      </li>
      <li>
        <h2><a href="#/tournaments">Tournaments</a></h2>
        <p>Race other people on the same puzzle. There’s one every hour, or you can make your own.</p>
      </li>
      <li>
        <h2><a href="#/rules">How to play</a></h2>
        <p>Rules and controls.</p>
      </li>
    </ul>
  </main>

  <aside class="daily">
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

  <aside class="live"><Live /></aside>

  <aside class="pattern">
    <section class="box">
      <h2>Pattern of the day</h2>
      <div class="in">
        <h3>{p.name}</h3>
        <p class="what">{p.what}</p>
        {#if lesson}<Story {lesson} />{/if}
        <p class="find"><a href="#/pattern/{p.slug}">Practice</a></p>
      </div>
    </section>
  </aside>
</div>

<style>
  /* Phones get one column, with the boxes underneath. Wider ones put those on the right, then on both sides. */
  .topbar { display: flex; justify-content: flex-end; gap: 6px; max-width: 1040px; margin: 0 auto 12px; }
  h1 { font: 700 34px/42px var(--serif); letter-spacing: -0.01em; color: var(--blue); }
  .home { display: grid; grid-template-columns: minmax(0, 1fr); gap: 32px 56px; align-items: start; max-width: 1040px; margin: 8px auto 0; }
  aside { min-width: 0; }
  @media (min-width: 800px) {
    .home { grid-template: 'main daily' auto 'main live' auto 'main pattern' 1fr / minmax(0, 1fr) 360px; gap: 24px 44px; }
    main { grid-area: main; } .daily { grid-area: daily; } .live { grid-area: live; } .pattern { grid-area: pattern; }
  }
  /* The sides match, so the middle one is in the middle of the page */
  @media (min-width: 1240px) {
    .topbar, .home { max-width: 1336px; }
    .home { grid-template: 'live main daily' auto 'pattern main daily' 1fr / 340px minmax(0, 1fr) 340px; gap: 24px 40px; }
    h1 { text-align: center; }
  }
  /* Five columns. Nothing in the last one yet. */
  @media (min-width: 1740px) {
    :global(.page:has(> .home)) { max-width: 2060px; }
    .topbar, .home { max-width: 2004px; }
    .home { grid-template: 'pattern live main daily .' auto / minmax(280px, 330px) minmax(300px, 340px) minmax(400px, 520px) minmax(300px, 340px) minmax(280px, 330px); gap: 24px 36px; justify-content: center; }
  }
  .places { margin: 14px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--rule); }
  .places li { padding: 14px 0; border-bottom: 1px solid var(--hair); }
  .jump { display: flex; gap: 20px; margin-top: 4px; }

  .box { border: 1px solid var(--rule); }
  .box h2 { padding: 6px 14px; background: var(--sand); border-bottom: 1px solid var(--rule); font-size: 14px; line-height: 22px; }
  .in { padding: 14px; }
  .what { margin-bottom: 14px; font-size: 13px; line-height: 20px; }
  .pattern :global(.say) { min-height: 72px; font-size: 14px; line-height: 24px; }
  h3 { margin: 0 0 4px; font-size: 16px; line-height: 22px; }
  .find { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--hair); }
  .daily ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
  .daily li a { display: block; text-decoration: none; }
  .daily li strong { display: block; margin-top: 6px; text-decoration: underline; }
  .daily li small { display: block; font-size: 12px; line-height: 17px; color: var(--soft); font-variant-numeric: tabular-nums; }
  .date { margin-bottom: 10px; font-size: 13px; line-height: 20px; }
  .foot { margin-top: 12px; font-size: 13px; line-height: 20px; color: var(--soft); }
</style>
