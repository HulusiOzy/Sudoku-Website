<script lang="ts">
  import { onDestroy } from 'svelte'
  import { burst } from '../lib/confetti'
  import { Fill } from '../lib/fill.svelte'
  import Grid from '../lib/Grid.svelte'
  import Header from '../lib/Header.svelte'
  import Notes from '../lib/Notes.svelte'
  import { prefs } from '../lib/prefs.svelte'
  import { clock, levelName } from '../lib/sudoku'
  import { Seat, lasting, until } from '../lib/tournament.svelte'
  let { id, watch = false }: { id: string; watch?: boolean } = $props()

  // svelte-ignore state_referenced_locally
  const seat = new Seat(id, watch)
  onDestroy(() => seat.close())
  let named = prefs.name
  $effect(() => { if (prefs.name !== named) { named = prefs.name; seat.rename() } })
  const room = $derived(seat.room)
  const me = $derived(room?.players.find((p) => p.you))
  const place = $derived((room?.players.findIndex((p) => p.you) ?? -1) + 1)
  const title = $derived(room ? `${levelName(room.level)} tournament` : 'Tournament')
  const won = $derived(room?.players.filter((p) => p.secs).length ?? 0)
  const chairs = $derived(Array.from({ length: 8 }, (_, i) => ({ i, p: room?.players[i] })))
  const nth = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`

  let fill = $state.raw<Fill | null>(null)
  $effect(() => {
    if (seat.watching || !room?.puzzle || fill) return
    const f = new Fill(room.puzzle), had = seat.saved()
    if (had && f.start.every((x, i) => !x || x === had.v[i])) { f.v = had.v; f.n = had.n }
    fill = f
  })
  $effect(() => { if (fill && !seat.watching) seat.save([...fill.v], [...fill.n]) })
  const grid = $derived(fill?.text ?? '')
  let sent = ''
  $effect(() => {
    if (!seat.watching && grid && grid !== sent && (fill!.mine || fill!.past.length)) {
      sent = grid
      seat.board(grid)
    }
  })

  /* Right or wrong is only known at the end here: the server keeps the answer to itself */
  let finished = false
  $effect(() => {
    if (!me?.secs || finished) return
    finished = true
    if (fill?.past.length) burst(document.querySelector('.board')!)
  })

  const link = $derived(`${location.origin}/#/tournament/${id}`)
  let copied = $state(false)
  async function copy() {
    try { await navigator.clipboard.writeText(link); copied = true; setTimeout(() => (copied = false), 2000) } catch { document.querySelector<HTMLInputElement>('#link')?.select() }
  }
</script>

{#snippet leave()}<a href="#/tournaments" onclick={() => seat.leave()}>Leave</a>{/snippet}

<Header {title} up={{ title: 'Tournaments', href: '#/tournaments' }} help={!fill && !(seat.watching && room?.puzzle)} />
{#if seat.error}
  <h1>{title}</h1>
  <p class="gap" role="alert">{seat.error}</p>
  <p class="gap"><a href="#/tournaments">See the other tournaments</a></p>
{:else if !room}
  <p>{seat.watching ? 'Loading…' : 'Joining…'}</p>
{:else if room.state === 'open'}
  <main class="lobby">
    <h1 aria-live="polite">{room.starts ? `Starts in ${clock(until(seat.clock.now, room.starts))}` : 'Waiting for people'}</h1>
    {#if seat.watching}
      <p class="gap">
        {#if seat.notice}{seat.notice}{:else}This tournament hasn’t started yet.{/if}
        {#if room.mins} Once it starts, there’s {lasting(room.mins)} to finish.{/if}
      </p>
    {:else}
      <p class="gap">You’re <strong>{me?.name}</strong>.
        {#if room.custom && !me?.host && !room.starts}{room.players[0]?.name} starts it when everyone’s here.{/if}
        {#if room.mins}Once it starts, there’s {lasting(room.mins)} to finish.{/if}
        {#if (room.mins ?? 0) > 60}You can close the page and come back with the same link, in this browser.{/if}</p>
      {#if room.custom}
        <label for="link">Send this link to up to 7 people</label>
        <div class="link"><input id="link" readonly value={link} onfocus={(e) => e.currentTarget.select()} /><button class="btn" onclick={copy}>{copied ? 'Copied' : 'Copy'}</button></div>
      {/if}
    {/if}
    <table class="t">
      <thead><tr><th scope="col" style="width: 16%">Seat</th><th scope="col">Who</th></tr></thead>
      <tbody>
        {#each chairs as { p, i } (i)}
          <tr class={{ you: p?.you, free: !p }}><th scope="row">{i + 1}</th><td>{p ? p.name : 'free'}{p?.you ? ' (you)' : p?.host ? ' (host)' : ''}</td></tr>
        {/each}
      </tbody>
    </table>
    <p class="after">
      {#if seat.watching}
        {#if room.players.length < 8}<button class="btn main" onclick={() => seat.joinNow()} disabled={seat.joining}>{seat.joining ? 'Joining…' : 'Join tournament'}</button>{/if}
        <a href="#/tournaments">Back to tournaments</a>
      {:else}
        {#if me?.host && !room.starts}<button class="btn main" onclick={() => seat.start()}>{room.players.length > 1 ? `Start with ${room.players.length} people` : 'Start on your own'}</button>{/if}
        {@render leave()}
      {/if}
    </p>
    {#if seat.lost}<p role="alert">Lost the connection. Trying again…</p>{/if}
  </main>
{:else if seat.watching && room.puzzle}
  <div class="cols">
    <main class="board-side">
      <div class="board" role="img" aria-label="Initial board">
        {#each [...room.puzzle] as c}
          <div class={{ given: c !== '.' }}>{c === '.' ? '' : c}</div>
        {/each}
      </div>
    </main>
    <aside class="words">
      <div class="head"><h1>{title}</h1><span>{clock(Math.floor(Math.max(0, ((room.state === 'over' ? room.ends! : seat.clock.now) - room.starts!) / 1000)))}</span></div>
      <p class="say" aria-live="polite">
        {#if seat.notice}{seat.notice}
        {:else if room.state === 'over'}It’s over. {won ? `${room.players[0].name} won.` : 'Nobody finished it.'}
        {:else if seat.lost}Lost the connection. Trying again…
        {:else if won}{room.players[0].name} won. {clock(until(seat.clock.now, room.ends))} left.
        {:else}Live now. {clock(until(seat.clock.now, room.ends))} left.{/if}
      </p>
      {#if room.state === 'racing' && room.players.length < 8}
        <p class="join-row"><button class="btn main" onclick={() => seat.joinNow()} disabled={seat.joining}>{seat.joining ? 'Joining…' : 'Join tournament'}</button></p>
      {/if}
      <table class="t">
        <thead><tr><th scope="col" style="width: 16%">Place</th><th scope="col">Who</th><th scope="col" style="width: 34%">Filled in</th></tr></thead>
        <tbody>
          {#each room.players as p, i}
            <tr class={{ free: p.away && !p.secs }}><td>{i + 1}</td><td>{p.name}</td><td>{p.secs ? clock(Math.floor(p.secs)) : p.away ? 'left' : `${p.filled} of ${room.cells}`}</td></tr>
          {/each}
        </tbody>
      </table>
      <p class="after"><a href="#/tournaments">Back to tournaments</a></p>
    </aside>
  </div>
{:else if !fill}
  <h1>{title}</h1>
  <p class="gap">Nobody joined this one. <a href="#/tournaments">See when the next one opens</a></p>
{:else}
  <div class="cols">
    <main class="board-side"><Grid {fill} /></main>
    <aside class="words">
      <div class="head"><h1>{title}</h1><span>{clock(Math.floor(me?.secs ?? Math.max(0, ((room.state === 'over' ? room.ends! : seat.clock.now) - room.starts!) / 1000)))}</span></div>
      <p class="say" aria-live="polite">
        {#if me?.secs}{place === 1 ? 'You won' : `You came ${nth(place)}`}, in {clock(Math.floor(me.secs))}.
        {:else if room.state === 'over'}It’s over. {won ? `${room.players[0].name} won.` : 'Nobody finished it.'}
        {:else if seat.lost}Lost the connection. Keep going, it’ll catch up.
        {:else if fill.full}Every cell is full, but something’s wrong.
        {:else if won}{room.players[0].name} won. You can still finish ({clock(until(seat.clock.now, room.ends))} left).
        {:else}You’re {me?.name}. Ends in {clock(until(seat.clock.now, room.ends))}.{/if}
      </p>
      <table class="t">
        <thead><tr><th scope="col" style="width: 16%">Place</th><th scope="col">Who</th><th scope="col" style="width: 34%">Filled in</th></tr></thead>
        <tbody>
          {#each room.players as p, i}
            <tr class={{ you: p.you, free: p.away && !p.secs }}><td>{i + 1}</td><td>{p.name}{p.you ? ' (you)' : ''}</td><td>{p.secs ? clock(Math.floor(p.secs)) : p.away ? 'left' : `${p.filled} of ${room.cells}`}</td></tr>
          {/each}
        </tbody>
      </table>
      <Notes height={240} />
      <p class="after">{#if room.state === 'over'}<a href="#/tournaments">Back to tournaments</a>{:else}{@render leave()}{/if}</p>
    </aside>
  </div>
{/if}

<style>
  .lobby { max-width: 560px; }
  h1, .head, .t { font-variant-numeric: tabular-nums; }
  .gap { margin: 6px 0 16px; }
  .link { display: flex; gap: 8px; margin: 4px 0 18px; }
  input { flex: 1; min-width: 0; height: 44px; padding: 0 10px; font: inherit; border: 1px solid var(--edge); border-radius: 2px; background: #fff; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 4px; }
  .say { min-height: 22px; margin-bottom: 12px; }
  .join-row { margin-bottom: 14px; }
  .words .t { margin-bottom: 16px; }
  .t { table-layout: fixed; } .t td:nth-child(2) { overflow-wrap: anywhere; }
  .words .t :is(th, td):last-child { white-space: nowrap; }
  @media (max-width: 480px) { .words .t th:first-child { width: 19% !important; } }
  .after { display: flex; align-items: center; gap: 20px; margin-top: 16px; }
  .btn:disabled { opacity: 0.5; cursor: default; }
</style>
