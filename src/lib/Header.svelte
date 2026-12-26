<script lang="ts">
  import PlayerName from './PlayerName.svelte'
  import Settings from './Settings.svelte'
  let { title, up, h1 = false, help = true }: { title: string; up?: { title: string; href: string }; h1?: boolean; help?: boolean } = $props()
</script>

<svelte:head><title>{title} - Powerdoku</title></svelte:head>
{#snippet arrow()}<span class="arrow"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 10H4M9 5L4 10L9 15" /></svg></span>{/snippet}
{#snippet then()}<svg class="then" viewBox="0 0 8 12" aria-hidden="true"><path d="M2 1.5L6.5 6L2 10.5" /></svg>{/snippet}

<header>
  {#if up}<a class="back" href={up.href} aria-label="Back to {up.title}">{@render arrow()}</a>{/if}
  <span class="trail">
    <a class="name" href="#/">{#if !up}{@render arrow()}{/if}Powerdoku</a>
    {#if up}<span class="step parent">{@render then()}<a class="up" href={up.href}>{up.title}</a></span>{/if}
    <span class={['step', 'here', { twice: !up && !h1 }]}>{@render then()}<svelte:element this={h1 ? 'h1' : 'span'}>{title}</svelte:element></span>
  </span>
  <div class="right">
    {#if help}<a class="help" href="#/rules">How to play</a>{/if}
    <div class="who"><PlayerName /></div>
    <Settings />
  </div>
</header>

<style>
  header { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
  h1 { font: inherit; }
  .trail { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; min-width: 0; }
  .step { display: flex; align-items: center; gap: 10px; }
  .name { display: flex; align-items: center; gap: 12px; font: 700 23px/32px var(--serif); letter-spacing: -0.01em; text-decoration: none; }
  .name:hover, .back:hover { color: var(--blue); }
  .arrow { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border: 1px solid var(--rule); border-radius: 2px; background: var(--sand); }
  a:hover > .arrow { border-color: var(--edge); background: #ebe3c0; }
  .up { text-decoration: none; } .up:hover { color: var(--blue); text-decoration: underline; }
  svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .then { flex: none; width: 7px; height: 11px; stroke: var(--edge); stroke-width: 1.5; }
  .right { margin-left: auto; display: flex; align-items: center; gap: 6px; flex: none; }
  .help { margin-right: 8px; white-space: nowrap; font-size: 13px; }
  /* Phones get two lines: the site and its buttons, then the page and your name. The arrow already goes to the page above. */
  @media (max-width: 640px) {
    header { flex-wrap: wrap; gap: 8px 0; margin-bottom: 12px; }
    header::after { content: ''; order: 1; flex: 0 0 100%; margin-top: -8px; }
    .trail, .right { display: contents; }
    .back { margin-right: 10px; }
    .name { margin-right: auto; gap: 10px; font-size: 20px; }
    .help { margin-right: 4px; }
    .parent, .here > .then { display: none; }
    .here { order: 2; flex: 1 1 0; min-width: 40%; font-size: 15px; font-weight: 700; }
    .twice { display: none; } /* The page starts with the same heading */
    .who { order: 2; margin-left: auto; display: flex; max-width: 60%; margin-right: -10px; }
  }
</style>
