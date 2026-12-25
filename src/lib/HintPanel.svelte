<script lang="ts">
  import type { Hint } from './hint.svelte'
  import { lessonFor } from './lessons'
  import { wording } from './patterns'
  import Story from './Story.svelte'
  import { colOf, rowOf } from './sudoku'
  let { hint }: { hint: Hint } = $props()
  const m = $derived(hint.move)
  const w = $derived(m?.pattern && wording(m.pattern))
  const lesson = $derived(m?.pattern && lessonFor(m.pattern.slug, m.found?.hint))
  let learn = $state(false)
  $effect(() => { void hint.move; learn = false })
</script>

{#if m || hint.msg}
  <section class="hint" aria-live="polite">
    <button class="quiet x" aria-label="Close the hint" onclick={() => hint.close()}>×</button>
    {#if !m}<p>{hint.msg}</p>
    {:else}
      <h2>{w ? `Look for ${w.some}` : 'One of your numbers is wrong'}</h2>
      {#if hint.stage === 2}<p>It’s in row {rowOf(m.cell) + 1}.</p>
      {:else if hint.stage === 3}<p>It’s in row {rowOf(m.cell) + 1}, column {colOf(m.cell) + 1}.</p>
      {:else if hint.stage === 4}{#each m.text as t}<p>{t}</p>{/each}
        {#if m.pic?.links.some((l) => l.solid) && m.pic.lines}<p class="soft">{m.pic.lines}</p>{/if}{/if}
      <div class="row">
        <button class="btn main" onclick={() => (hint.stage === 4 ? hint.close() : hint.ask())}>{['', 'Which row?', 'Which column?', 'Show me', 'Clear'][hint.stage]}</button>
        {#if lesson}<button class="linklike" aria-expanded={learn} onclick={() => (learn = !learn)}>{learn ? 'Hide the lesson' : 'How does it work?'}</button>{/if}
      </div>
      {#if learn && lesson}<div class="learn">{#key lesson.shape}<Story lesson={lesson.lesson} />{/key}</div>{/if}
    {/if}
  </section>
{/if}

<style>
  .hint { position: relative; margin-bottom: 16px; padding: 12px 14px 14px; border: 1px solid var(--rule); border-top: 3px solid #e2b714; border-radius: 3px; }
  h2 { margin: 0 32px 4px 0; }
  p { margin-bottom: 6px; }
  .soft { color: var(--soft); font-size: 13px; line-height: 20px; }
  .x { position: absolute; top: 4px; right: 4px; width: 36px; height: 36px; font-size: 20px; line-height: 1; color: var(--soft); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin-top: 10px; }
  .learn { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--hair); }
</style>
