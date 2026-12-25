<script lang="ts">
  import { untrack } from 'svelte'
  import { fetchToday } from '../lib/api'
  import { load, nextAt, progress, save, type Today } from '../lib/daily'
  import { Fill } from '../lib/fill.svelte'
  import Grid from '../lib/Grid.svelte'
  import { Hint } from '../lib/hint.svelte'
  import HintPanel from '../lib/HintPanel.svelte'
  import Header from '../lib/Header.svelte'
  import Notes from '../lib/Notes.svelte'
  import { LEVELS, clock, levelName, type Level } from '../lib/sudoku'
  let { level }: { level: Level } = $props()

  let today = $state.raw<Today | null>(null)
  let fill = $state.raw<Fill | null>(null)
  let secs = $state(0)
  $effect(() => {
    let cancelled = false
    fetchToday().then((t) => {
      if (cancelled) return
      const f = new Fill(t.puzzles[level].puzzle), had = load(t.day, level, t.puzzles[level].puzzle)
      if (had) { f.v = had.v; f.n = had.n; secs = had.secs }
      today = t; fill = f
    })
    return () => { cancelled = true }
  })
  const solution = $derived(today?.puzzles[level].solution ?? '')
  const done = $derived(!!fill && fill.text === solution)
  const hint = $derived(fill && !done ? new Hint(fill, solution) : undefined)
  // Filling something in puts the hint away
  $effect(() => { void fill?.text; untrack(() => hint)?.close() })
  $effect(() => {
    if (!fill) return
    fill.locked = done
    if (done) return
    const h = setInterval(() => secs++, 1000)
    return () => clearInterval(h)
  })
  $effect(() => { if (today && fill && (fill.past.length || secs)) save(level, { day: today.day, v: fill.v, n: fill.n, secs }) })

  // `done` is read so that this one's tab updates as it's solved
  const all = $derived(today ? LEVELS.map((l) => ({ ...l, ...progress(today!, l.id), ...(l.id === level ? { solved: done, secs } : {}) })) : [])
  const next = $derived(all.find((l) => !l.solved))
</script>

<Header title="Daily puzzles" h1 />
{#if !today || !fill}
  <p>Loading…</p>
{:else}
  <div class="cols">
    <main class="board-side">
      <nav aria-label="Today’s puzzles">
        {#each all as l}<a href="#/daily/{l.id}" aria-current={l.id === level ? 'page' : undefined}>{l.name}<span>{l.solved ? clock(l.secs) : l.mine && l.id !== level ? 'started' : ''}</span></a>{/each}
      </nav>
      <Grid {fill} {solution} {hint} />
    </main>
    <aside class="words">
      <div class="head"><h2>{today.date}, {levelName(level).toLowerCase()}</h2><span>{clock(secs)}</span></div>
      <p class="say" aria-live="polite">
        {#if done}<strong>Solved in {clock(secs)}.</strong>
          {#if next}Next: <a href="#/daily/{next.id}">{next.name.toLowerCase()}</a>.{:else}That’s all three. New ones at {nextAt()}.{/if}
        {:else if fill.full}Every cell is full, but something’s wrong.
        {:else}There are three each day, the same for everyone. New ones at {nextAt()}.{/if}
      </p>
      {#if hint}<HintPanel {hint} />{/if}
      <Notes height={311} />
    </aside>
  </div>
{/if}

<style>
  nav { display: flex; border: 1px solid var(--rule); border-bottom: 0; }
  nav a { flex: 1; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; min-height: 44px; padding: 10px 14px; text-decoration: none; }
  nav a + a { border-left: 1px solid var(--rule); }
  nav a:hover { background: var(--band); }
  nav [aria-current] { background: var(--sand); color: var(--ink); font-weight: 700; }
  nav span { font-size: 13px; font-weight: 400; color: var(--soft); }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 4px; }
  nav, .head { font-variant-numeric: tabular-nums; }
  .say { min-height: 44px; margin-bottom: 14px; }
  @media (max-width: 480px) { nav a { padding: 10px 8px; } }
</style>
