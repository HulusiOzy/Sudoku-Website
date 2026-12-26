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
  <nav aria-labelledby="patterns">
    <h2 id="patterns">Patterns</h2>
    <div class="groups">
      {#each groups as g}
        <section><h3>{g.name}</h3>{#each g.items as p}<a href="#/pattern/{p.slug}">{p.name}</a>{/each}</section>
      {/each}
    </div>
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
  nav { flex: 0 0 208px; font-size: 13px; }
  nav h2 { margin-bottom: 10px; line-height: 22px; }
  section { break-inside: avoid; padding-bottom: 5px; border: 1px solid var(--rule); }
  section + section { margin-top: -1px; }
  h3 { margin: 0 0 5px; padding: 3px 12px; background: var(--sand); border-bottom: 1px solid var(--rule); font-size: 13px; line-height: 20px; }
  nav a { display: block; padding: 0 12px; line-height: 22px; text-decoration: none; }
  nav a:hover { background: var(--lit); color: var(--blue); text-decoration: underline; }
  @media (pointer: coarse) { nav a { padding-block: 6px; } }
  main { flex: 0 1 620px; min-width: min(100%, 300px); }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 10px; }
  .top .linklike { min-height: 0; margin-left: 8px; }
  .time { font-variant-numeric: tabular-nums; }
  aside { flex: 1 1 220px; max-width: 340px; min-width: 0; }
  @media (max-width: 1200px) { aside :global(.pad) { height: 311px !important; } }
  @media (max-width: 943px) { nav { order: 3; flex: 1 1 100%; } .groups { columns: 2; column-gap: 16px; } section, section + section { margin: 0 0 12px; } main { flex: 1 1 100%; max-width: 620px; } aside { max-width: 620px; flex-basis: 100%; } }
</style>
