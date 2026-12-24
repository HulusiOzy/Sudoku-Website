<script lang="ts">
  import { fetchAvailableIds } from '../lib/api'
  import Header from '../lib/Header.svelte'
  import { groups, pattern, wording } from '../lib/patterns'
  import { LEVELS, boardsFor } from '../lib/sudoku'
  import Switch from '../lib/Switch.svelte'
  let detailed = $state(false)
  let level = $state('easy')
  let hardest = $state('x-wing')
  let liveIds = $state.raw<Set<number> | null>(null)
  $effect(() => {
    let cancelled = false
    fetchAvailableIds().then((ids) => { if (!cancelled && ids) liveIds = ids })
    return () => { cancelled = true }
  })
  const hasBoards = (ids: number[]) => (liveIds ? ids.some((id) => liveIds!.has(id)) : boardsFor(ids).length > 0)
  const says = $derived(detailed ? `This one has ${wording(pattern(hardest)!).some} in it.` : LEVELS.find((l) => l.id === level)!.says)
</script>

<Header title="New puzzle" />
<main>
  <div class="head"><h1>New puzzle</h1><Switch bind:on={detailed} label="Detailed" /></div>
  <div class="pick">
    {#if detailed}
      <label for="hardest">Pattern</label>
      <select id="hardest" bind:value={hardest}>
        {#each groups as g}<optgroup label={g.name}>{#each g.items as p}<option value={p.slug} disabled={!hasBoards(p.ids)}>{p.name}</option>{/each}</optgroup>{/each}
      </select>
    {:else}
      <label for="level">Level</label>
      <select id="level" bind:value={level}>{#each LEVELS as l}<option value={l.id}>{l.name}</option>{/each}</select>
    {/if}
    <a class="btn main" href="#/play/{detailed ? hardest : level}">Start</a>
  </div>
  <p class="says" aria-live="polite">{says}</p>
</main>

<style>
  main { max-width: 460px; }
  .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  select { flex: 1 1 160px; min-width: 0; height: 44px; padding: 0 10px; border: 1px solid var(--edge); border-radius: 2px; background: #fff; }
  .btn { padding: 10px 22px; }
  .says { margin-top: 8px; color: var(--soft); }
</style>
