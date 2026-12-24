<script lang="ts">
  import { fetchDaily } from '../lib/api'
  import { load, patternOfTheDay, today } from '../lib/daily'
  import { patterns, wording } from '../lib/patterns'
  import { people, soonest } from '../lib/races.svelte'
  import { LEVELS, clock, levelName, parse } from '../lib/sudoku'
  let day = $state.raw(today())
  const had = $derived(load(day.day)), p = patternOfTheDay()
  const given = $derived(parse(day.puzzle)), now = $derived(had?.v ?? given)
  const solved = $derived(now.join('') === day.solution)
  const mine = $derived(now.filter((v, i) => v && !given[i]).length)
  const next = $derived(soonest())
  $effect(() => {
    let cancelled = false
    fetchDaily().then((live) => { if (!cancelled) day = live })
    return () => { cancelled = true }
  })
</script>

<svelte:head><title>Sudoku</title></svelte:head>

<div class="home">
  <main>
    <h1>Sudoku</h1>
    <p class="first">Play on your own, practise one pattern at a time, or race other people. There’s nothing to sign up for.</p>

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
        <h2><a href="#/races">Race</a></h2>
        <p>Up to 8 people get the same puzzle. The first correct grid wins.</p>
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
      <h2>Next race</h2>
      <div class="in race">
        <p><strong>{levelName(next.level)}</strong>, {people(next)} of 8 people<br />{people(next) ? `Starts in ${clock(next.left)}` : 'Starts when someone joins'}</p>
        <a class="btn main" href="#/race/{next.level}" aria-label="Join the {next.level} race">Join</a>
      </div>
    </section>
    <section class="box">
      <h2>Puzzle of the day</h2>
      <div class="in">
        <p class="date">{day.date}, {day.level}</p>
        <a class="mini" href="#/daily" aria-label="Open the puzzle of the day" tabindex="-1">
          <span class="board">{#each now as v, i}<span class={{ given: given[i] }}>{v || ''}</span>{/each}</span>
        </a>
        <div class="foot">
          {#if solved}<p>You solved it in {clock(had!.secs)}. There’s a new one tomorrow.</p>
          {:else}
            <a class="btn main" href="#/daily">{mine ? 'Carry on' : 'Play'}</a>
            {#if mine}<p>{mine} filled in, {now.filter((v) => !v).length} to go.</p>{/if}
          {/if}
        </div>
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
  .race { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-variant-numeric: tabular-nums; }
  .date { margin-bottom: 10px; font-size: 13px; line-height: 20px; }
  .mini { display: block; text-decoration: none; }
  .foot { display: flex; align-items: center; gap: 14px; margin-top: 12px; font-size: 13px; line-height: 20px; }
  .btn { padding: 10px 20px; font-size: 14px; line-height: 22px; }
  @media (max-width: 480px) { aside { flex-basis: 100%; } }
</style>
