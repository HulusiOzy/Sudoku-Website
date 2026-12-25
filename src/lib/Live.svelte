<script lang="ts">
  import Mini from './Mini.svelte'
  import { clock, levelName } from './sudoku'
  import { Ticker, lastListing, listing, until, type Listing } from './tournament.svelte'
  /** The hourly tournaments going on now, for the home page. Custom ones stay between the people with the link. */
  const SHOWN = 4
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
  const live = $derived((list?.hourly ?? []).filter((h) => h.state === 'open' || h.state === 'racing').map((h) => ({ ...h, board: h.board || '.'.repeat(81), players: h.players ?? [] })))
  const at = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
</script>

<section>
  <h2>Live matches</h2>
  {#if live.length}
    <ul>
      {#each live as m (m.id)}
        <li>
          <div class="top">
            <div class="mini"><Mini puzzle={m.board} cells={m.board} /></div>
            <div class="what">
              <h3>{levelName(m.level)}</h3>
              <p class="time">{m.state === 'open' ? `Starts in ${clock(until(ticker.now, m.starts))}` : `${clock(until(ticker.now, m.ends))} left`}</p>
              {#if m.state === 'racing'}<p class="soft">Already started</p>
              {:else if m.people >= list!.seats}<p class="soft">Full</p>
              {:else}<a class="btn main" href="#/tournament/{m.id}" aria-label="Join the {m.level} match">Join</a>{/if}
            </div>
          </div>
          {#if m.players.length}
            <ol>
              {#each m.players.slice(0, SHOWN) as p (p.name)}
                <li class={{ soft: p.away && !p.secs }}><span class="name">{p.name}</span><span>{m.state === 'open' ? 'ready' : p.secs ? clock(Math.floor(p.secs)) : p.away ? 'left' : `${p.filled} of ${m.cells}`}</span></li>
              {/each}
            </ol>
            {#if m.players.length > SHOWN}<p class="soft more">and {m.players.length - SHOWN} more</p>{/if}
          {:else}<p class="soft more">Nobody’s here yet.</p>{/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p class="none">
      {#if list}Nobody’s playing right now. The next ones open at {at(list.next)}, or you can <a href="#/tournaments">make your own</a>.
      {:else if lost}Can’t reach the matches right now.
      {:else}Loading…{/if}
    </p>
  {/if}
</section>

<style>
  section { border: 1px solid var(--rule); }
  h2 { padding: 6px 14px; background: var(--sand); border-bottom: 1px solid var(--rule); font-size: 14px; line-height: 22px; }
  h3 { margin: 0; font-size: 14px; line-height: 20px; }
  ul, ol { margin: 0; padding: 0; list-style: none; }
  ul > li { padding: 14px; } ul > li + li { border-top: 1px solid var(--hair); }
  .top { display: flex; gap: 14px; }
  .mini { flex: none; width: 92px; }
  .what { min-width: 0; font-size: 13px; line-height: 20px; }
  .time, ol { font-variant-numeric: tabular-nums; }
  .btn { margin-top: 6px; padding: 5px 18px; min-height: 0; line-height: 22px; }
  @media (pointer: coarse) { .btn { padding-block: 10px; } }
  ol { margin-top: 10px; font-size: 13px; line-height: 21px; }
  ol li { display: flex; justify-content: space-between; gap: 10px; white-space: nowrap; }
  .name { overflow: hidden; text-overflow: ellipsis; }
  .soft { color: var(--soft); }
  .more { margin-top: 2px; font-size: 13px; line-height: 21px; } .top + .more { margin-top: 10px; }
  .none { padding: 14px; font-size: 13px; line-height: 20px; }
</style>
