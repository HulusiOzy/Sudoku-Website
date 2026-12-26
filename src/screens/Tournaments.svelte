<script lang="ts">
  import Header from '../lib/Header.svelte'
  import { LEVELS, clock, levelName } from '../lib/sudoku'
  import { Ticker, create, lasting, lastListing, listing, until, type Listing } from '../lib/tournament.svelte'
  let list = $state.raw<Listing | null>(lastListing())
  let error = $state(''), level = $state('medium'), making = $state(false), problem = $state('')
  /** Minutes, or 0 for a time of your own */
  const TIMES = [[15, '15 min'], [30, '30 min'], [60, '1 hour'], [180, '3 hours'], [720, '12 hours'], [1440, '24 hours'], [0, 'Other']] as const
  let time = $state(60), hours = $state<number | null>(2), minutes = $state<number | null>(0)
  const mins = $derived(time || Math.round((hours ?? 0) * 60 + (minutes ?? 0)))
  const fits = $derived(mins >= 5 && mins <= 1440)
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
    if (!fits) return
    making = true; problem = ''
    try { location.hash = `#/tournament/${await create(level, mins)}` } catch (e) { problem = (e as Error).message; making = false }
  }
</script>

<Header title="Tournaments" />
<div class="cols">
  <main>
    <h1>Tournaments</h1>
    <section>
      <h2>Hourly</h2>
      <p>One for each level, every hour. You can join before it starts, or jump in late while it’s live and a seat is free.</p>
      {#if list}
        <table class="t">
          <thead><tr><th scope="col" style="width: 22%">Level</th><th scope="col" style="width: 20%">People</th><th scope="col">When</th><th scope="col" style="width: 16%"></th></tr></thead>
          <tbody>
            {#each list.hourly as h}
              <tr>
                <th scope="row">{levelName(h.level)}</th>
                <td>{h.state === 'open' || h.state === 'racing' ? `${h.people} of ${list.seats}` : ''}</td>
                <td>{#if h.state === 'open'}Starts in {clock(until(ticker.now, h.starts))}{:else if h.state === 'racing'}Live, {clock(until(ticker.now, h.ends))} left{:else}Next one opens at {at(list.next)}{/if}</td>
                <td>
                  {#if (h.state === 'open' || h.state === 'racing') && h.people < list.seats}<a href="#/tournament/{h.id}" aria-label="Join the {h.level} tournament">Join</a>
                  {:else if h.state === 'racing'}<a href="#/watch/{h.id}" aria-label="Watch the {h.level} tournament">Watch</a>{/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else if !error}<p class="soft">Loading…</p>{/if}
      {#if error}<p role="alert">{error}</p>{/if}
    </section>
    {#if list?.custom?.length}
      <section>
        <h2>Live custom</h2>
        <table class="t">
          <thead><tr><th scope="col" style="width: 22%">Level</th><th scope="col" style="width: 20%">People</th><th scope="col">When</th><th scope="col" style="width: 16%"></th></tr></thead>
          <tbody>
            {#each list.custom as c (c.id)}
              <tr>
                <th scope="row">{levelName(c.level)}</th>
                <td>{c.people} of {list.seats}</td>
                <td>{#if c.state === 'racing'}Live, {clock(until(ticker.now, c.ends))} left{:else if c.starts}Starts in {clock(until(ticker.now, c.starts))}{:else}Waiting · {lasting(c.mins ?? 60)}{/if}</td>
                <td>
                  {#if c.people < list.seats}<a href="#/tournament/{c.id}" aria-label="Join the custom {c.level} tournament">Join</a>
                  {:else if c.state === 'racing'}<a href="#/watch/{c.id}" aria-label="Watch the custom {c.level} tournament">Watch</a>{/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </section>
    {/if}
    <section>
      <h2>Custom</h2>
      <p>Make your own tournament. Pick a level and a time, send the link to up to 7 people, and start it when you’re ready.</p>
      <div class="pick">
        <label for="level">Level</label>
        <select id="level" bind:value={level}>{#each LEVELS as l}<option value={l.id}>{l.name}</option>{/each}</select>
      </div>
      <fieldset>
        <legend>Time to finish</legend>
        <div class="times">
          {#each TIMES as [m, name]}<label><input type="radio" name="time" value={m} bind:group={time} /><span>{name}</span></label>{/each}
        </div>
        {#if !time}
          <div class="own">
            <input id="hours" type="number" inputmode="numeric" min="0" max="24" bind:value={hours} /><label for="hours">hours</label>
            <input id="minutes" type="number" inputmode="numeric" min="0" max="59" bind:value={minutes} /><label for="minutes">minutes</label>
          </div>
          <p class="soft" aria-live="polite">{fits ? `That’s ${lasting(mins)}.` : 'Pick a time from 5 minutes to 24 hours.'}</p>
        {/if}
      </fieldset>
      <button class="btn main" onclick={make} disabled={making || !fits}>Create tournament</button>
      {#if problem}<p role="alert">{problem}</p>{/if}
    </section>
  </main>
  <aside>
    <h2>How it works</h2>
    <ol>
      <li>Everyone gets the same puzzle. You can join before it starts or jump into a live match.</li>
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
  fieldset { min-width: 0; margin: 0 0 16px; padding: 0; border: 0; } legend { padding: 0; margin-bottom: 6px; }
  .times { display: flex; flex-wrap: wrap; gap: 8px; }
  .times input { position: absolute; opacity: 0; }
  .times span { display: block; padding: 10px 14px; border: 1px solid var(--edge); border-radius: 2px; cursor: pointer; }
  .times span:hover { background: var(--band); }
  .times :checked + span { border-color: var(--blue); background: var(--lit); color: var(--blue); }
  .times :focus-visible + span { outline: 2px solid var(--blue); outline-offset: 1px; }
  .own { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0 6px; }
  .own input { width: 72px; height: 44px; padding: 0 10px; font: inherit; border: 1px solid var(--edge); border-radius: 2px; background: #fff; }
  .own label { margin-right: 10px; }
  .btn:disabled { opacity: 0.5; cursor: default; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 8px; }
  select { flex: 0 1 200px; min-width: 0; height: 44px; padding: 0 10px; border: 1px solid var(--edge); border-radius: 2px; background: #fff; }
</style>
