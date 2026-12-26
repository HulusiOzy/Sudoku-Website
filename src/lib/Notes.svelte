<script lang="ts">
  import { Notes } from './notes'
  let { height }: { height: number } = $props()
</script>

<h2>Notes</h2>
<div class="pad" style:height="{height}px" role="textbox" aria-multiline="true" aria-label="Notes" tabindex="0" {@attach (el) => { new Notes(el as HTMLElement) }}></div>

<style>
  h2 { margin-bottom: 10px; }
  .pad { flex: none; overflow-y: auto; padding: 10px 14px; border: 1px solid var(--rule); border-radius: 3px; position: relative; scroll-padding: 10px; white-space: pre-wrap; overflow-wrap: anywhere; cursor: text; outline: 0; font-size: 13px; line-height: 20px; }
  @media (pointer: coarse) { .pad { line-height: 24px; } }
  .pad:focus { border-color: var(--ink); }
  .pad :global {
    > div { min-height: 20px; position: relative; }
    [data-k^='h'] { font-weight: 700; }
    [data-k='h1'] { font-size: 16px; line-height: 26px; }
    [data-k='li'], [data-k='ol'] { padding-left: 24px; }
    [data-k='li']::before, [data-k='ol']::before { content: '•'; position: absolute; left: 4px; color: var(--soft); }
    [data-k='ol']::before { content: attr(data-n) '.'; left: 0; }
    code { font: 12.5px/18px ui-monospace, Menlo, Consolas, monospace; background: var(--sand); padding: 1px 4px; border-radius: 3px; }
  }
</style>
