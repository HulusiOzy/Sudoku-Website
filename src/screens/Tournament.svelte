<script lang="ts">
  import { onDestroy } from 'svelte'
  import { burst } from '../lib/confetti'
  import { Fill } from '../lib/fill.svelte'
  import Grid from '../lib/Grid.svelte'
  import Header from '../lib/Header.svelte'
  import Notes from '../lib/Notes.svelte'
  import { clock, levelName } from '../lib/sudoku'
  import { Seat, until } from '../lib/tournament.svelte'
  let { id }: { id: string } = $props()

  // svelte-ignore state_referenced_locally
  const seat = new Seat(id)
  onDestroy(() => seat.close())
  const room = $derived(seat.room)
  const me = $derived(room?.players.find((p) => p.you))
  const place = $derived((room?.players.findIndex((p) => p.you) ?? -1) + 1)
  const title = $derived(room ? `${levelName(room.level)} tournament` : 'Tournament')
  const won = $derived(room?.players.filter((p) => p.secs).length ?? 0)
  const chairs = $derived(Array.from({ length: 8 }, (_, i) => ({ i, p: room?.players[i] })))
  const nth = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`

  /* A refresh in the middle of a game shouldn't cost you your board */
  const key = $derived(`board-${id}`)
  let fill = $state.raw<Fill | null>(null)
  $effect(() => {
    if (!room?.puzzle || fill) return
    const f = new Fill(room.puzzle)
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as { v: number[]; n: number[] } | null
      if (saved?.v?.length === 81 && saved.n?.length === 81 && f.start.every((x, i) => !x || x === saved.v[i])) { f.v = saved.v; f.n = saved.n }
    } catch { /* start fresh */ }
    fill = f
  })
  $effect(() => {
    if (!fill) return
    try { sessionStorage.setItem(key, JSON.stringify({ v: fill.v, n: fill.n })) } catch { /* fine without */ }
  })
  const grid = $derived(fill?.text ?? '')
  $effect(() => { if (grid && (fill!.mine || fill!.past.length)) seat.board(grid) })

  /* Right or wrong is only known at the end here: the server keeps the answer to itself */
  let finished = false
  $effect(() => {
    if (!me?.secs || finished) return
    finished = true
    if (fill?.past.length) burst(document.querySelector('.board')!, true)
  })

  const link = $derived(`${location.origin}/#/tournament/${id}`)
  let copied = $state(false)
  async function copy() {
    try { await navigator.clipboard.writeText(link); copied = true; setTimeout(() => (copied = false), 2000) } catch { document.querySelector<HTMLInputElement>('#link')?.select() }
  }
</script>

{#snippet leave()}<a href="#/tournaments" onclick={() => seat.leave()}>Leave</a>{/snippet}

<Header {title} up={{ title: 'Tournaments', href: '#/tournaments' }} help={!fill} />
{#if seat.error}
  <h1>{title}</h1>
  <p class="gap" role="alert">{seat.error}</p>
  <p class="gap"><a href="#/tournaments">See the other tournaments</a></p>
{:else if !room}
  <p>Joining…</p>
{:else if room.state === 'open'}
  <main class="lobby">
    <h1 aria-live="polite">{room.starts ? `Starts in ${clock(until(seat.clock.now, room.starts))}` : 'Waiting for people'}</h1>
    <p class="gap">You’re <strong>{me?.name}</strong> this time.
      {#if room.custom && !me?.host && !room.starts}{room.players[0]?.name} starts it when everyone’s here.{/if}</p>
    {#if room.custom}
      <label for="link">Send this link to up to 7 people</label>
      <div class="link"><input id="link" readonly value={link} onfocus={(e) => e.currentTarget.select()} /><button class="btn" onclick={copy}>{copied ? 'Copied' : 'Copy'}</button></div>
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
      {#if me?.host && !room.starts}<button class="btn main" onclick={() => seat.start()}>{room.players.length > 1 ? `Start with ${room.players.length} people` : 'Start on your own'}</button>{/if}
      {@render leave()}
    </p>
    {#if seat.lost}<p role="alert">Lost the connection. Trying again…</p>{/if}
  </main>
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
        {:else if won}{room.players[0].name} won. You can still finish.
        {:else}You’re {me?.name}. Ends in {clock(until(seat.clock.now, room.ends))}.{/if}
      </p>
      <table class="t">
        <thead><tr><th scope="col" style="width: 16%">Place</th><th scope="col">Who</th><th scope="col" style="width: 34%">Filled in</th></tr></thead>
        <tbody>
          {#each room.players as p, i (p.name)}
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
  .words .t { margin-bottom: 16px; }
  .after { display: flex; align-items: center; gap: 20px; margin-top: 16px; }
</style>
