<script lang="ts">
  import { fetchDaily, fetchPattern, fetchPuzzle } from '../lib/api'
  import { load, save, today } from '../lib/daily'
  import { Fill } from '../lib/fill.svelte'
  import Grid from '../lib/Grid.svelte'
  import Header from '../lib/Header.svelte'
  import Notes from '../lib/Notes.svelte'
  import { groups, type Pattern } from '../lib/patterns'
  import { puzzleFor } from '../lib/puzzles'
  import { boardsFor, clock, levelName, pick, shuffled, type Level } from '../lib/sudoku'
  let { level, pattern, daily = false }: { level?: Level; pattern?: Pattern; daily?: boolean } = $props()

  // svelte-ignore state_referenced_locally
  const day = daily ? today() : null, had = day && load(day.day, day.puzzle)
  const localNext = () => {
    if (day) return day
    if (level) return puzzleFor(level)
    const pool = boardsFor(pattern!.ids)
    return pool.length ? shuffled(pick(pool)) : puzzleFor('hard')
  }
  const first = localNext()
  let game = $state.raw(first)
  let fill = $state.raw(new Fill(first.puzzle))
  let secs = $state(had?.secs ?? 0)
  let liveDay = $state(day?.day ?? 0)
  // svelte-ignore state_referenced_locally
  if (had) { fill.v = had.v; fill.n = had.n }
  const done = $derived(fill.text === game.solution)
  $effect(() => {
    if (done) return
    const h = setInterval(() => secs++, 1000)
    return () => clearInterval(h)
  })
  let touched = !!had
  $effect(() => { if (fill.past.length) touched = true; if (daily && touched && liveDay) save({ day: liveDay, v: fill.v, n: fill.n, secs }) })

  // Upgrade initial board from the live Blood backend if the player hasn't moved yet
  $effect(() => {
    let cancelled = false
    async function loadLive() {
      if (daily) {
        const d = await fetchDaily()
        if (cancelled) return
        if (d.puzzle !== game.puzzle) {
          game = d
          fill = new Fill(d.puzzle)
          const saved = load(d.day, d.puzzle)
          if (saved) { fill.v = saved.v; fill.n = saved.n; secs = saved.secs; touched = true } else { secs = 0; touched = false }
        }
        liveDay = d.day
      } else if (level) {
        const nextGame = await fetchPuzzle(level)
        if (!cancelled && !fill.past.length) {
          game = nextGame
          fill = new Fill(nextGame.puzzle)
          secs = 0
        }
      } else if (pattern) {
        const nextGame = await fetchPattern(pattern.ids)
        if (!cancelled && nextGame && !fill.past.length) {
          game = nextGame
          fill = new Fill(nextGame.puzzle)
          secs = 0
        }
      }
    }
    loadLive()
    return () => { cancelled = true }
  })

  async function again() {
    if (level) {
      game = await fetchPuzzle(level)
    } else if (pattern) {
      game = (await fetchPattern(pattern.ids)) ?? localNext()
    } else {
      game = localNext()
    }
    fill = new Fill(game.puzzle)
    secs = 0
  }
</script>

<Header title={daily ? 'Puzzle of the day' : `${level ? levelName(level) : pattern!.name} puzzle`} h1 />
<div class="play">
  <nav aria-label="Patterns">
    {#each groups as g}
      <div><h2>{g.name}</h2>{#each g.items as p}<a href="#/pattern/{p.slug}">{p.name}</a>{/each}</div>
    {/each}
  </nav>
  <main>
    <div class="top">
      <span aria-live="polite">
        {#if done}<strong>Solved.</strong>
          {#if daily}There’s a new one tomorrow.{:else}<button class="linklike" onclick={again}>New puzzle</button>{/if}
        {:else if fill.full}Every cell is full, but the red ones are wrong.{/if}
      </span>
      <span class="time">{clock(secs)}</span>
    </div>
    <Grid {fill} solution={game.solution} />
  </main>
  <aside><Notes height={621} /></aside>
</div>

<style>
  .play { display: flex; flex-wrap: wrap; gap: 32px 44px; align-items: flex-start; }
  nav { flex: 0 0 208px; font-size: 13px; line-height: 20px; }
  nav div { margin-bottom: 14px; break-inside: avoid; }
  nav h2 { margin-bottom: 2px; font-size: 13px; line-height: 20px; }
  nav a { display: block; width: fit-content; line-height: 20.5px; }
  main { flex: 0 1 620px; min-width: min(100%, 300px); }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 10px; }
  .top .linklike { min-height: 0; margin-left: 8px; }
  .time { font-variant-numeric: tabular-nums; }
  aside { flex: 1 1 220px; max-width: 320px; min-width: 0; }
  @media (max-width: 1200px) { aside :global(.pad) { height: 311px !important; } }
  @media (max-width: 943px) { nav { order: 3; flex: 1 1 100%; columns: 2; column-gap: 24px; } main { flex: 1 1 100%; max-width: 620px; } aside { max-width: 620px; flex-basis: 100%; } }
</style>
