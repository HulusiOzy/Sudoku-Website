<script lang="ts">
  import { warmUpPatterns } from '../lib/api'
  import Header from '../lib/Header.svelte'
  import { groups, patterns, type Group } from '../lib/patterns'
  $effect(() => { void warmUpPatterns(patterns.flatMap((p) => p.ids)) })
</script>

{#snippet table(g: Group)}
  <h2>{g.title}</h2>
  <table class="t">
    <thead><tr><th scope="col" style="width: 42%">Pattern</th><th scope="col">What to look for</th></tr></thead>
    <tbody>{#each g.items as p}<tr><th scope="row"><a href="#/pattern/{p.slug}">{p.name}</a></th><td>{p.cue}</td></tr>{/each}</tbody>
  </table>
{/snippet}

<Header title="Patterns" />
<main>
  <h1>Patterns</h1>
  <p>Pick one to practise it.</p>
  <div class="two">
    <div>{@render table(groups[0])}{@render table(groups[1])}</div>
    <div>{@render table(groups[2])}{@render table(groups[3])}</div>
  </div>
</main>

<style>
  main { max-width: 1120px; }
  p { margin: 4px 0 18px; }
  h2 { margin-bottom: 6px; }
  .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr)); gap: 0 44px; font-size: 13px; line-height: 20px; }
  .t { margin-bottom: 24px; }
  .t th, .t td { padding: 4px 10px; }
  @media (pointer: coarse) { .t th, .t td { padding-block: 9px; } }
</style>
