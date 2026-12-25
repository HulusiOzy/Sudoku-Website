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
  const first = localNext()
  let game = $state.raw(first)
  let fill = $state.raw(new Fill(first.puzzle))
  let secs = $state(0)
  const done = $derived(fill.text === game.solution)
  const hint = $derived(new Hint(fill, game.solution))
  // Filling something in puts the hint away
  $effect(() => { void fill.text; untrack(() => hint).close() })
  $effect(() => {
    if (done) return
    const h = setInterval(() => secs++, 1000)
    return () => clearInterval(h)
  })

  // Upgrade initial board from the live Blood backend if the player hasn't moved yet
  $effect(() => {
    let cancelled = false
    async function loadLive() {
      if (level) {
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
    <Grid {fill} solution={game.solution} hint={done ? undefined : hint} />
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
