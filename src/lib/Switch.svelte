<script lang="ts">
  let { on = $bindable(), label, onflip }: { on: boolean; label: string; onflip?: () => void } = $props()
</script>

<button class="quiet" role="switch" aria-checked={on} onclick={() => { on = !on; onflip?.() }}>{label}<span aria-hidden="true" class={{ on }}></span></button>

<style>
  button { display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 8px; margin: 0 -8px; white-space: nowrap; }
  span { flex: none; width: 38px; height: 22px; padding: 3px; border-radius: 11px; border: 1px solid var(--edge); background: #fff; }
  span::before { content: ''; display: block; width: 14px; height: 14px; border-radius: 7px; background: var(--soft); }
  .on { border-color: var(--blue); background: var(--blue); }
  .on::before { margin-left: auto; background: #fff; }
</style>
