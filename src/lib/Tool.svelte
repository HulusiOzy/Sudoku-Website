<script lang="ts">
  const paths = {
    undo: 'M7 4L3 8L7 12M3.5 8H12A4.5 4.5 0 0 1 12 17H8',
    erase: 'M7 4.5H17.5V15.5H7L2 10ZM10 8L14 12M14 8L10 12',
    hint: 'M7.5 14.5H12.5M8.5 17.5H11.5M7.5 14.5C7.5 12 5 11 5 7.5A5 5 0 0 1 15 7.5C15 11 12.5 12 12.5 14.5',
    reset: 'M4 4V8.5H8.5M4.4 8.5A6.5 6.5 0 1 1 3.7 12',
    pencil: 'M3.5 16.5L4.5 12.5L13.5 3.5L16.5 6.5L7.5 15.5ZM11.5 5.5L14.5 8.5',
  }
  let { icon, label, onclick, pressed }: { icon: keyof typeof paths; label: string; onclick: () => void; pressed?: boolean } = $props()
</script>

<button class={['quiet', { pressed }]} {onclick} aria-pressed={pressed}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={paths[icon]} /></svg>{label}</button>

<style>
  button { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 14px; font-size: 13px; }
  svg { width: 18px; height: 18px; fill: none; stroke: var(--blue); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  /* Icon over label on phones, so they all fit on one line under the board */
  @media (max-width: 480px) { button { flex-direction: column; justify-content: center; gap: 4px; height: 54px; padding: 0; font-size: 12px; line-height: 16px; } svg { width: 21px; height: 21px; } }
  .pressed { background: var(--lit); color: var(--blue); }
</style>
