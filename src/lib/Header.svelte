<script lang="ts">
  let { title, up, h1 = false, help = true }: { title: string; up?: { title: string; href: string }; h1?: boolean; help?: boolean } = $props()
</script>

<svelte:head><title>{title} - Sudoku</title></svelte:head>
<header>
  <a class="back" href={up?.href ?? '#/'} aria-label="Back"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17 10H3.5M9 4.5L3.5 10L9 15.5" /></svg></a>
  <span class="trail"><a href="#/">Sudoku</a> &gt; {#if up}<a href={up.href}>{up.title}</a> &gt;{' '}{/if}<svelte:element this={h1 ? 'h1' : 'span'}>{title}</svelte:element></span>
  {#if help}<a class="help" href="#/rules">How to play</a>{/if}
</header>

<style>
  header { display: flex; align-items: center; margin-bottom: 14px; }
  h1 { display: inline; font: inherit; }
  .trail { min-width: 0; }
  .back { display: grid; place-items: center; flex: none; width: 44px; height: 44px; margin: -8px 0 -8px -12px; }
  svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .help { margin-left: auto; padding-left: 16px; white-space: nowrap; }
</style>
