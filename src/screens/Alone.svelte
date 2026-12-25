<script lang="ts">
  import { untrack } from 'svelte'
  import { fetchPattern, fetchPuzzle } from '../lib/api'
  import { Fill } from '../lib/fill.svelte'
  import Grid from '../lib/Grid.svelte'
  import { Hint } from '../lib/hint.svelte'
  import HintPanel from '../lib/HintPanel.svelte'
  import Header from '../lib/Header.svelte'
  import Notes from '../lib/Notes.svelte'
  import { groups, type Pattern } from '../lib/patterns'
  import { puzzleFor } from '../lib/puzzles'
  import { boardsFor, clock, levelName, pick, shuffled, type Level } from '../lib/sudoku'
  let { level, pattern }: { level?: Level; pattern?: Pattern } = $props()

  const localNext = () => {
    if (level) return puzzleFor(level)
    const pool = boardsFor(pattern!.ids)
    return pool.length ? shuffled(pick(pool)) : puzzleFor('hard')
  }
  /** An empty board until the puzzle arrives, so a different one never shows first */
  const blank = '.'.repeat(81)
  let loading = $state(true)
  let game = $state.raw({ puzzle: blank, solution: '' })
  let fill = $state.raw(new Fill(blank))
  let secs = $state(0)
  const done = $derived(fill.text === game.solution)
  const hint = $derived(new Hint(fill, game.solution))
  // Filling something in puts the hint away
  $effect(() => { void fill.text; untrack(() => hint).close() })
  $effect(() => {
    if (done || loading) return
    const h = setInterval(() => secs++, 1000)
    return () => clearInterval(h)
  })

  // Falls back to the puzzles built into the site if the server can't be reached
  const next = async () => (level ? await fetchPuzzle(level) : await fetchPattern(pattern!.ids)) ?? localNext()
  function start(g: { puzzle: string; solution: string }) { game = g; fill = new Fill(g.puzzle); secs = 0; loading = false }
  const again = async () => start(await next())
  $effect(() => {
    let cancelled = false
    next().then((g) => { if (!cancelled) start(g) })
    return () => { cancelled = true }
  })
</script>

<Header title="{level ? levelName(level) : pattern!.name} puzzle" h1 />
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
          <button class="linklike" onclick={again}>New puzzle</button>
        {:else if fill.full}Every cell is full, but something’s wrong.{/if}
      </span>
      <span class="time">{clock(secs)}</span>
    </div>
    <Grid {fill} solution={game.solution} hint={done || loading ? undefined : hint} />
  </main>
  <aside><HintPanel {hint} /><Notes height={621} /></aside>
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
  aside { flex: 1 1 220px; max-width: 340px; min-width: 0; }
  @media (max-width: 1200px) { aside :global(.pad) { height: 311px !important; } }
  @media (max-width: 943px) { nav { order: 3; flex: 1 1 100%; columns: 2; column-gap: 24px; } main { flex: 1 1 100%; max-width: 620px; } aside { max-width: 620px; flex-basis: 100%; } }
</style>
