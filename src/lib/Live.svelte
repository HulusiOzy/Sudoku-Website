<script lang="ts">
  import Mini from './Mini.svelte'
  import { clock, levelName } from './sudoku'
  import { Ticker, lastListing, lasting, listing, until, type Listing } from './tournament.svelte'
  /** Active tournaments (both hourly and custom) for the home page, with the initial board and live scores. */
  let list = $state.raw<Listing | null>(lastListing())
  let lost = $state(false)
  const ticker = new Ticker()
  // svelte-ignore state_referenced_locally
  if (list) ticker.set(list.now)
  $effect(() => {
    const load = () => { if (!list || !document.hidden) listing().then((l) => { list = l; lost = false; ticker.set(l.now) }, () => { lost = true }) }
    load()
    const h = setInterval(load, 4000)
    document.addEventListener('visibilitychange', load)
    return () => { clearInterval(h); document.removeEventListener('visibilitychange', load); ticker.stop() }
  })
  const live = $derived.by(() => {
    const all = [...(list?.hourly ?? []), ...(list?.custom ?? [])]
      .filter((h) => h.id && (h.state === 'open' || h.state === 'racing'))
      .map((h) => ({ ...h, board: h.board || '.'.repeat(81), players: h.players ?? [] }))
    const rank = (h: (typeof all)[number]) => (h.people > 0 ? (h.state === 'racing' ? 0 : 1) : 2)
    return all.sort((a, b) => rank(a) - rank(b))
  })
  const at = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
</script>

<section>
  <h2>Live tournaments</h2>
  {#if live.length}
    <ul>
      {#each live as m (m.id)}
        <li>
          <div class="meta">
            <h3>{levelName(m.level)}{#if m.custom}<span class="tag">Custom</span>{/if}</h3>
            <span class="time">
              {#if m.state === 'racing'}{clock(until(ticker.now, m.ends))} left
              {:else if m.starts}Starts in {clock(until(ticker.now, m.starts))}
              {:else}Waiting · {lasting(m.mins ?? 60)}{/if}
            </span>
          </div>
          <div class="body">
            <a class="mini" href={m.state === 'racing' ? `#/watch/${m.id}` : `#/tournament/${m.id}`} aria-label="{m.state === 'racing' ? 'Watch' : 'Join'} the {m.level} tournament">
              <Mini puzzle={m.board} cells={m.board} numbers={m.state === 'racing'} />
            </a>
            <div class="side">
              {#if m.players.length}
                <ol>
                  {#each m.players as p (p.name)}
                    <li class={{ soft: p.away && !p.secs }}>
                      <span class="name" title={p.name}>{p.name}</span>
                      <span class={['score', { solved: !!p.secs }]}>
                        {#if m.state === 'open'}{p.host ? 'host' : 'ready'}
                        {:else if p.secs}{clock(Math.floor(p.secs))}
                        {:else if p.away}left
                        {:else}{p.filled}/{m.cells}{/if}
                      </span>
                    </li>
                  {/each}
                </ol>
              {:else}
                <p class="soft empty">Nobody’s here yet.</p>
              {/if}
              <div class="actions">
                {#if m.people < list!.seats}
                  <a class="btn main" href="#/tournament/{m.id}" aria-label="Join the {m.level} tournament">Join</a>
                {:else}
                  <span class="soft full">Full</span>
                {/if}
                {#if m.state === 'racing'}
                  <a class="watch" href="#/watch/{m.id}" aria-label="Watch the {m.level} tournament">Watch</a>
                {/if}
              </div>
            </div>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="none">
      {#if list}Nobody’s playing right now. The next ones open at {at(list.next)}, or you can <a href="#/tournaments">make your own</a>.
      {:else if lost}Can’t reach the tournaments right now.
      {:else}Loading…{/if}
    </p>
  {/if}
</section>

<style>
  section { border: 1px solid var(--rule); }
  h2 { padding: 6px 14px; background: var(--sand); border-bottom: 1px solid var(--rule); font-size: 14px; line-height: 22px; }
  h3 { margin: 0; font-size: 14px; line-height: 20px; display: flex; align-items: center; gap: 6px; }
  .tag { padding: 0 5px; font-size: 11px; line-height: 16px; font-weight: 400; color: var(--soft); background: var(--band); border: 1px solid var(--hair); border-radius: 2px; }
  .meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 8px; margin-bottom: 8px; }
  .time { font-size: 12px; line-height: 18px; color: var(--soft); font-variant-numeric: tabular-nums; white-space: nowrap; }
  ul, ol { margin: 0; padding: 0; list-style: none; }
  ul > li { padding: 14px; } ul > li + li { border-top: 1px solid var(--hair); }
  .body { display: flex; gap: 12px; align-items: flex-start; }
  .mini { flex: none; width: 132px; display: block; }
  .side { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 132px; }
  ol { font-size: 12px; line-height: 19px; font-variant-numeric: tabular-nums; }
  ol li { display: flex; justify-content: space-between; gap: 8px; white-space: nowrap; }
  .name { overflow: hidden; text-overflow: ellipsis; }
  .score { flex: none; color: var(--soft); }
  .score.solved { color: var(--ink); font-weight: 700; }
  .empty { font-size: 12px; line-height: 19px; }
  .actions { display: flex; align-items: center; gap: 12px; margin-top: auto; padding-top: 8px; }
  .btn { padding: 4px 14px; min-height: 0; font-size: 13px; line-height: 22px; }
  @media (pointer: coarse) { .btn { padding-block: 8px; } }
  .watch, .full { font-size: 13px; }
  .soft { color: var(--soft); }
  .none { padding: 14px; font-size: 13px; line-height: 20px; }
  @media (max-width: 380px) { .mini { width: 112px; } .side { min-height: 112px; } }
</style>
