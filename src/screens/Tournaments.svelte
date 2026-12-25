<script lang="ts">
  import Header from '../lib/Header.svelte'
  import { LEVELS, clock, levelName } from '../lib/sudoku'
  import { Ticker, create, lastListing, listing, until, type Listing } from '../lib/tournament.svelte'
  let list = $state.raw<Listing | null>(lastListing())
  let error = $state(''), level = $state('medium'), making = $state(false), problem = $state('')
  const ticker = new Ticker()
  // svelte-ignore state_referenced_locally
  if (list) ticker.set(list.now)
  $effect(() => {
    const load = () => listing().then((l) => { list = l; error = ''; ticker.set(l.now) }, (e: Error) => { error = e.message })
    load()
    const h = setInterval(load, 3000)
    return () => { clearInterval(h); ticker.stop() }
  })
  const at = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  async function make() {
    making = true
    try { location.hash = `#/tournament/${await create(level)}` } catch (e) { problem = (e as Error).message; making = false }
  }
</script>

<Header title="Tournaments" />
<div class="cols">
  <main>
    <h1>Tournaments</h1>
    <section>
      <h2>Hourly</h2>
      <p>One for each level, every hour. You can join in the first 15 minutes, then it starts. If all 8 seats fill up, it starts sooner.</p>
      {#if list}
        <table class="t">
          <thead><tr><th scope="col" style="width: 22%">Level</th><th scope="col" style="width: 20%">People</th><th scope="col">When</th><th scope="col" style="width: 16%"></th></tr></thead>
          <tbody>
            {#each list.hourly as h}
              <tr>
                <th scope="row">{levelName(h.level)}</th>
                <td>{h.state === 'open' || h.state === 'racing' ? `${h.people} of ${list.seats}` : ''}</td>
                <td>{#if h.state === 'open'}Starts in {clock(until(ticker.now, h.starts))}{:else}{h.state === 'racing' ? 'Playing now, next' : 'Next one'} opens at {at(list.next)}{/if}</td>
                <td>{#if h.state === 'open' && h.people < list.seats}<a href="#/tournament/{h.id}" aria-label="Join the {h.level} tournament">Join</a>{/if}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else if !error}<p class="soft">Loading…</p>{/if}
      {#if error}<p role="alert">{error}</p>{/if}
    </section>
    <section>
      <h2>Custom</h2>
      <p>Make your own tournament. Pick a level, send the link to up to 7 people, and start it when you’re ready.</p>
      <div class="pick">
        <label for="level">Level</label>
        <select id="level" bind:value={level}>{#each LEVELS as l}<option value={l.id}>{l.name}</option>{/each}</select>
        <button class="btn main" onclick={make} disabled={making}>Create tournament</button>
      </div>
      {#if problem}<p role="alert">{problem}</p>{/if}
    </section>
  </main>
  <aside>
    <h2>How it works</h2>
    <ol>
      <li>Everyone gets the same puzzle at the same moment.</li>
      <li>You see how many cells the others have filled, not what they put in.</li>
      <li>The first correct grid wins. You can keep going after that.</li>
    </ol>
  </aside>
</div>

<style>
  main { flex: 1 1 460px; max-width: 620px; min-width: 0; }
  h1 { margin-bottom: 14px; } h2 { margin-bottom: 4px; }
  section { margin-bottom: 32px; } section > p { margin-bottom: 12px; }
  aside { flex: 1 1 280px; max-width: 420px; }
  .t { font-variant-numeric: tabular-nums; } .soft { color: var(--soft); }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 8px; }
  select { flex: 0 1 200px; min-width: 0; height: 44px; padding: 0 10px; border: 1px solid var(--edge); border-radius: 2px; background: #fff; }
</style>
