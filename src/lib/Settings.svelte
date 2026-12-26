<script lang="ts">
  import { prefs } from './prefs.svelte'
  import Switch from './Switch.svelte'
  let open = $state(false)
  let wrap: HTMLElement
  let button: HTMLButtonElement
  function key(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return
    open = false
    button.focus()
  }
</script>

<svelte:window onclick={(e) => { if (open && !wrap.contains(e.target as Node)) open = false }} onkeydown={key} />

<div class="wrap" bind:this={wrap}>
  <button class={['quiet', 'open', { on: open }]} bind:this={button} aria-expanded={open} aria-controls="settings" onclick={() => (open = !open)}>
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.5H9.5M14 6.5H17M3 13.5H6M10.5 13.5H17" /><circle cx="11.75" cy="6.5" r="2.25" /><circle cx="8.25" cy="13.5" r="2.25" /></svg>Settings
  </button>
  {#if open}
    <section id="settings" aria-label="Settings">
      <h2>Settings</h2>
      <div class="in">
        <Switch label="Highlight matching numbers" bind:on={() => prefs.highlight, (on) => prefs.setHighlight(on)} />
        <Switch label="Clear pencil marks for me" bind:on={() => prefs.autoClear, (on) => prefs.setAutoClear(on)} />
      </div>
    </section>
  {/if}
</div>

<style>
  /* Pulled out by its padding, so the word itself lines up with the edge of the page */
  .wrap { position: relative; flex: none; margin-right: -10px; }
  .open { display: flex; align-items: center; gap: 7px; height: 36px; margin: -4px 0; padding: 0 10px; font-size: 13px; line-height: 20px; }
  .on { background: var(--sand); }
  svg { flex: none; width: 18px; height: 18px; fill: none; stroke: var(--blue); stroke-width: 1.5; stroke-linecap: round; }
  section { position: absolute; top: calc(100% + 10px); right: 10px; z-index: 40; border: 1px solid var(--rule); background: #fff; box-shadow: 0 6px 18px rgba(28, 28, 28, 0.1); }
  h2 { padding: 6px 14px; background: var(--sand); border-bottom: 1px solid var(--rule); font-size: 14px; line-height: 22px; }
  .in { padding: 4px 14px; font-size: 13px; }
  .in :global(button) { width: calc(100% + 16px); justify-content: space-between; gap: 24px; }
  @media (pointer: coarse) { .open { height: 44px; margin: -8px 0; } }
</style>
