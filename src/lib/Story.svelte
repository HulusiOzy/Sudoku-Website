<script lang="ts">
  import { CELLS } from './sudoku'
  import type { Lesson } from './lessons'
  /** A picture lesson: one short sentence per step, with the board showing just that */
  let { lesson }: { lesson: Lesson } = $props()
  let n = $state(0)
  const s = $derived(lesson.steps[n])
  const key = (i: number) => `${Math.floor(i / 9)}${i % 9}`
  const groups = (i: number) => { const r = Math.floor(i / 9), c = i % 9; return [`r${r}`, `c${c}`, `b${Math.floor(r / 3) * 3 + Math.floor(c / 3)}`] }
  const look = (i: number) => {
    const k = key(i)
    return s.green?.includes(k) ? 'green' : s.yellow?.includes(k) ? 'yellow' : s.blue?.includes(k) ? 'blue' : s.tint?.some((t) => groups(i).includes(t)) ? 'tint' : ''
  }
  const cells = $derived(CELLS.map((i) => ({ k: key(i), has: lesson.cells[key(i)] ?? '', put: placed(key(i)), look: look(i) })))
  const placed = (k: string) => s.put?.find((p) => p.startsWith(`${k}:`))?.slice(3)
</script>

<div class="board" aria-hidden="true">
  {#each cells as { k, has, put, look } (k)}
    <div class={look}>
      {#if put}<b class="put">{put}</b>
      {:else if has[0] === '='}<b>{has[1]}</b>
      {:else if has}<span class={['maybe', { many: has.length > 3 }]}>{#each has as d}<span class={{ gone: s.out?.includes(`${k}:${d}`) }}>{d}</span>{/each}</span>{/if}
    </div>
  {/each}
</div>
<p class="say" aria-live="polite">{s.say}</p>
<div class="go">
  <button class="btn" disabled={!n} onclick={() => n--}>Back</button>
  <span>{n + 1} of {lesson.steps.length}</span>
  {#if n < lesson.steps.length - 1}<button class="btn main" onclick={() => n++}>Next</button>
  {:else}<button class="btn" onclick={() => (n = 0)}>Again</button>{/if}
</div>

<style>
  .board { max-width: 340px; margin: 0 auto; }
  .board > div { color: var(--ink); font-size: 6cqi; }
  .board > .tint { background: var(--band); }
  .board > .yellow { background: #ffe27a; }
  .board > .blue { background: #bcd7f7; }
  .board > .green { background: #b9e3b4; }
  .put { color: var(--blue); }
  .maybe { display: flex; gap: 0.12em; font-size: 4.7cqi; }
  .many { display: grid; grid-template-columns: auto auto; gap: 0 0.3em; font-size: 3.9cqi; line-height: 1.15; }
  .gone { position: relative; color: var(--red); }
  .gone::after { content: ''; position: absolute; inset: 45% -15% auto; border-top: 1.5px solid var(--red); transform: rotate(-35deg); }
  .say { min-height: 78px; margin: 12px 0 8px; font-size: 16px; line-height: 26px; }
  .go { display: flex; align-items: center; justify-content: space-between; }
  .go span { color: var(--soft); }
  .btn { min-width: 92px; } .btn:disabled { opacity: 0.4; cursor: default; }
</style>
