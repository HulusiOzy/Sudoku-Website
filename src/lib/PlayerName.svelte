<script lang="ts">
  import { tick } from 'svelte'
  import { MAX_NAME, prefs } from './prefs.svelte'
  /** The name other people see in tournaments. Click it to type a new one in its place. */
  let editing = $state(false)
  let draft = $state('')
  let input: HTMLInputElement | undefined = $state()
  let button: HTMLButtonElement | undefined = $state()

  async function edit() {
    draft = prefs.name
    editing = true
    await tick()
    input?.select()
  }
  async function done(save: boolean, refocus = false) {
    if (!editing) return
    editing = false
    if (save && draft !== prefs.name) prefs.setName(draft)
    if (refocus) { await tick(); button?.focus() }
  }
  function key(e: KeyboardEvent) {
    e.stopPropagation() // Digits typed here aren't for the board
    if (e.isComposing) return
    if (e.key === 'Enter') done(true, true)
    else if (e.key === 'Escape') done(false, true)
  }
</script>

{#if editing}
  <span class="edit">
    <span class="size" aria-hidden="true">{draft || 'Random name'}</span>
    <input bind:this={input} bind:value={draft} maxlength={MAX_NAME} size="1" placeholder="Random name" aria-label="Your name" autocomplete="off" spellcheck="false" onkeydown={key} onblur={() => done(true)} />
  </span>
{:else}
  <button class="quiet" bind:this={button} onclick={edit} title="Your name in tournaments. Click to change it.">
    <span class="sr">Your name: </span><span class="name">{prefs.name}</span>
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 16.5L4.5 12.5L13.5 3.5L16.5 6.5L7.5 15.5ZM11.5 5.5L14.5 8.5" /></svg>
  </button>
{/if}

<style>
  button, .edit { height: 36px; margin: -4px 0; font-size: 13px; line-height: 20px; font-weight: 700; white-space: nowrap; }
  button { display: flex; min-width: 0; align-items: center; gap: 7px; padding: 0 10px; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: pre; }
  svg { flex: none; width: 15px; height: 15px; fill: none; stroke: var(--blue); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  /* The hidden copy of the text keeps the box as wide as the name, so nothing jumps when you click it */
  .edit { display: inline-grid; min-width: 132px; overflow: hidden; }
  .edit > * { grid-area: 1 / 1; }
  .size { visibility: hidden; padding: 0 32px 0 10px; white-space: pre; }
  input { width: 100%; min-width: 0; height: 100%; padding: 0 9px; font: inherit; color: inherit; border: 1px solid var(--blue); border-radius: 2px; background: var(--band); }
  input:focus { outline: 1px solid var(--blue); outline-offset: 0; }
  input::placeholder { font-weight: 400; color: var(--soft); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (pointer: coarse) { button, .edit { height: 44px; margin: -8px 0; } .edit { font-size: 16px; } }
  @media (max-width: 640px) { .edit { margin-right: 10px; } }
</style>
