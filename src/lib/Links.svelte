<script lang="ts">
  import { spot, type Link } from './picture'
  /** The lines between small numbers. With `draw` they're drawn one after another. */
  let { links, draw = false, dots: rings }: { links: Link[]; draw?: boolean; dots?: Record<string, string> } = $props()
  const pause = $derived(Math.min(0.12, 1.6 / links.length))
  /** Stops just short of each number, so the line never covers it */
  const lines = $derived(links.map(({ a, b, solid }) => {
    const p = spot(a), q = spot(b), len = Math.hypot(q.x - p.x, q.y - p.y), gap = Math.min(0.19, len / 3), ux = (q.x - p.x) / len, uy = (q.y - p.y) / len
    return { solid, x1: p.x + ux * gap, y1: p.y + uy * gap, x2: q.x - ux * gap, y2: q.y - uy * gap }
  }))
  const dots = $derived(rings ? Object.entries(rings).map(([m, tone]) => ({ ...spot(m), tone })) : [...new Set(links.flatMap((l) => [l.a, l.b]))].map((m) => ({ ...spot(m), tone: 'plain' })))
</script>

<svg viewBox="0 0 9 9" class={{ draw }} aria-hidden="true">
  {#each lines as { solid, ...at }, k}
    {#if solid}<line {...at} pathLength="1" class="solid" style:animation-delay="{k * pause}s" />
    {:else}<line {...at} class="dashed" style:animation-delay="{k * pause}s" />{/if}
  {/each}
  {#each dots as { x, y, tone }}<circle class={tone} cx={x} cy={y} r="0.17" />{/each}
</svg>

<style>
  svg { position: absolute; inset: 2px; width: calc(100% - 4px); height: calc(100% - 4px); pointer-events: none; fill: none; stroke: var(--blue); mix-blend-mode: multiply; }
  line { stroke-width: 0.055; stroke-linecap: round; opacity: 0.85; }
  .dashed { stroke-dasharray: 0.1 0.13; }
  circle { stroke-width: 0.03; }
  .green { fill: #9fd998; }
  .yellow { fill: #ffdb5c; }
  .draw .solid { stroke-dasharray: 1; animation: grow 0.35s ease-out backwards; }
  .draw .dashed { animation: show 0.3s ease-out backwards; }
  @keyframes grow { from { stroke-dashoffset: 1; opacity: 0; } }
  @keyframes show { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .draw line { animation: none; } }
</style>
