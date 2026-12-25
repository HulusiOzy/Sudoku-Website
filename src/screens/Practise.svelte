<script lang="ts">
  import { untrack } from 'svelte'
  import { fetchPattern } from '../lib/api'
  import { burst } from '../lib/confetti'
  import { Cross } from '../lib/cross.svelte'
  import CrossGrid from '../lib/CrossGrid.svelte'
  import { Fill } from '../lib/fill.svelte'
  import { answers, cellName, mark, same, unmark } from '../lib/find'
  import Grid from '../lib/Grid.svelte'
  import Header from '../lib/Header.svelte'
  import { lessonFor } from '../lib/lessons'
  import Notes from '../lib/Notes.svelte'
  import Story from '../lib/Story.svelte'
  import { picture } from '../lib/picture'
  import { pattern as bySlug, wording, type Pattern } from '../lib/patterns'
  import { CELLS, boardsFor, colOf, parse, pick, rowOf, shuffled, type Position } from '../lib/sudoku'
  import Switch from '../lib/Switch.svelte'
  let { pattern: p }: { pattern: Pattern } = $props()

  /** Everything about one board, so Undo can bring the last one back after New puzzle */
  const deal = (board: Position) => ({
    board, right: answers(board), cross: new Cross(), fill: new Fill(board.puzzle),
    /** Singles aren't crossed out: you put the number in */
    put: board.id <= 1 ? new Fill(board.position, board.puzzle) : null,
  })
  const pool = $derived(boardsFor(p.ids))
  // svelte-ignore state_referenced_locally
  let game = $state.raw(pool.length ? deal(pool[0]) : null)
  // svelte-ignore state_referenced_locally
  let loading = $state(!pool.length)
  let past = $state.raw<NonNullable<typeof game>[]>([])
  let start = $state(false)
  let msg = $state('')
  let done = $state(false)
  let shown = $state(false)

  // Fetch a live Blood-generated board on mount (works for both standard & Exotic patterns)
  $effect(() => {
    let cancelled = false
    const ids = p.ids
    fetchPattern(ids).then((live) => {
      if (cancelled) return
      loading = false
      if (!live) return
      const untouched = !game || (!shown && !msg && !start && !game.cross.out.length && !game.cross.past.length && !game.fill.past.length && !(game.put && game.put.past.length))
      if (untouched) {
        game = deal(live)
        shown = false
        say('')
      }
    })
    return () => { cancelled = true }
  })

  const w = $derived(wording(p))
  const lesson = $derived(lessonFor(p.slug, game?.right[0]?.hint))
  const toGo = $derived(game ? parse(game.board.position).filter((v, i) => v && !game!.fill.v[i]).length : 0)
  const solved = $derived(game?.fill.text === game?.board.solution)

  /** Each press of Hint gives a bit more: what to look for, then its row, then its column */
  let level = 0
  /** How much of the pattern's drawing is on show */
  let step = $state(0)
  const pic = $derived(game && picture(game.board.id, game.right[0], game.board.before))
  let beam = $state.raw<{ cell: number; both: boolean } | undefined>()
  function hint() {
    const f = game!.right[0], [cell] = unmark(f.put ?? f.out[0])
    level = Math.min(level + 1, 3)
    if (level === 1) { say(f.hint); if (pic?.digit) game!.cross.lit = pic.digit; return }
    if (pic) {
      const lines = level === 3 && pic.lines
      say(lines || pic.cells); step = level - 1
      return
    }
    // No drawing for this one yet, so only point at a number it gets rid of
    const where = `row ${rowOf(cell) + 1}${level === 3 ? `, column ${colOf(cell) + 1}` : ''}`
    say(f.put ? `It’s in ${where}.` : `One of the numbers it rules out is in ${where}.`)
    beam = { cell, both: level === 3 }
  }
  $effect(() => { void game; level = 0; step = 0 })

  function say(text: string, ok = false) { msg = text; done = ok; beam = undefined }
  async function fresh() {
    if (game) past = [...past, game]
    const live = await fetchPattern(p.ids)
    if (live) {
      game = deal(live)
    } else if (pool.length) {
      game = deal(shuffled(pick(pool)))
    }
    shown = false; say('')
  }
  function back() {
    if (!past.length) return
    game = past[past.length - 1]; past = past.slice(0, -1)
    say('')
  }
  // Singles are checked as soon as a number goes in, and the message clears if it's taken out again
  $effect(() => {
    const put = game?.put
    if (!put?.past.length) return
    void put.v.join()
    untrack(() => (put.v.some((v, i) => v && !put.start[i]) ? check() : say('')))
  })
  function check() {
    const { board, right, cross, put } = game!
    if (put) {
      const mine = CELLS.filter((i) => put.v[i] && !put.start[i]).map((i) => mark(i, put.v[i]))
      if (!mine.length) return say('Nothing is filled in yet.')
      if (mine.some((m) => { const [i, d] = unmark(m); return Number(board.solution[i]) !== d })) return say('Not that one.')
      const hit = mine.find((m) => right.some((f) => f.put === m))
      if (!hit) return say(`That number is right, but it isn’t the ${w.noun}.`)
      const [i, d] = unmark(hit)
      burst(document.querySelector('.board')!)
      return say(mine.length === 1 ? `Solved, well done. ${cellName(i)[0].toUpperCase()}${cellName(i).slice(1)} is ${d === 8 ? 'an' : 'a'} ${d}.` : 'Solved, well done.', true)
    }
    const o = cross.out
    if (!o.length) return say('Nothing is crossed out yet.')
    if (o.some((m) => { const [i, d] = unmark(m); return Number(board.solution[i]) === d })) return say(o.length === 1 ? 'Not that one. It’s the right number for its cell.' : 'One of those is the right number for its cell.')
    const hit = right.find((f) => same(f.out, o))
    const covered = right.filter((f) => f.out.length && f.out.every((m) => o.includes(m)))
    const multiHit = !hit && covered.length > 1 && o.every((m) => covered.some((f) => f.out.includes(m)))
    if (hit || multiHit) { const [i, d] = unmark(o[0]); burst(document.querySelector('.board')!); return say(o.length === 1 ? `Solved, well done. The ${d} in ${cellName(i)} goes.` : `Solved, well done. ${o.length === 2 ? 'Both' : `All ${o.length}`} of them go.`, true) }
    const part = right.find((f) => o.every((m) => f.out.includes(m)))
    if (part) { const n = part.out.length - o.length; return say(`Right so far. There ${n === 1 ? 'is 1 more' : `are ${n} more`}.`) }
    if (right.some((f) => f.out.some((m) => o.includes(m)))) return say('There’s a right one in there, but so is something else.')
    say(o.length === 1 ? 'Not that one.' : 'Not those.')
  }
</script>

<Header title={p.name} up={{ title: 'Patterns', href: '#/patterns' }} />
{#if !game}
  <main class="none">
    <h1>{p.name}</h1>
    <p>{loading ? 'Finding a board…' : 'There are no boards for this one yet.'}</p>
    {@render about()}
  </main>
{:else}
  <div class="cols">
    <main class="board-side">
      {#key game}
        {#if start}<Grid fill={game.fill} solution={game.board.solution} check onempty={back} />
        {:else if game.put && !shown}<Grid fill={game.put} solution={game.board.solution} check onempty={back} {beam} />
        {:else}<CrossGrid board={game.board} cross={game.cross} answer={shown ? game.right[0] : undefined} onchange={() => say('')} onempty={back} {beam} {pic} {step} shapeMarks={game.right[0].shape} />{/if}
      {/key}
    </main>
    <aside class="words">
      <div class="head">
        <h1>{shown ? p.name : `Find the ${w.noun}`}</h1>
        {#if !shown}<Switch bind:on={start} label="From the start" onflip={() => say('')} />{/if}
      </div>
      {#if shown}
        {#each pic?.text ?? game.right[0].text as t}<p class="gap">{t}</p>{:else}<p class="gap">{game.right[0].out.length === 1 ? 'The crossed-out number is the one' : 'The crossed-out numbers are the ones'} it rules out.</p>{/each}
        <div class="row">
          <button class="btn main" onclick={fresh}>Next {w.noun}</button>
          <button class="linklike" onclick={() => { shown = false; start = true }}>Play this puzzle from the start</button>
        </div>
      {:else if start}
        <p class="gap" aria-live="polite">
          {#if solved}<strong>Solved.</strong>
          {:else if game.fill.full}Every cell is full, but the red ones are wrong.
          {:else if toGo}Solve it as usual. In this puzzle the {w.noun} turns up after about {toGo} more {toGo === 1 ? 'number' : 'numbers'}.
          {:else}You’re far enough to find the {w.noun} now.{/if}
        </p>
        <div class="row"><button class="btn" onclick={fresh}>New puzzle</button></div>
      {:else}
        <p class="gap">
          {#if game.put}There’s one on this board. Click its cell and put in the number.
          {:else}There’s one on this board. Click the small numbers it rules out to cross them out, then check. Click a number under the board to light it up.{/if}
        </p>
        <div class="row">
          {#if !game.put}<button class={['btn', { main: !done }]} onclick={check}>Check my answer</button>{/if}
          <button class="btn" onclick={hint}>Hint</button>
          <button class="linklike" onclick={() => { shown = true; say('') }}>Show me</button>
          <button class={['btn', 'new', { main: done }]} onclick={fresh}>New puzzle</button>
        </div>
        <p class="msg" aria-live="polite">{msg}</p>
      {/if}
      {@render about()}
      <Notes height={218} />
    </aside>
  </div>
{/if}

{#snippet about()}
  <div class="about">
    <h2>How it works</h2>
    {#key lesson.shape}<Story lesson={lesson.lesson} />{/key}
    {#if game && p.kinds?.[game.board.id]}<p class="more">{p.kinds[game.board.id]}</p>{/if}
    {#if p.see}<p class="more">See also: {#each p.see as s, i}{i ? ', ' : ''}<a href="#/pattern/{s}">{bySlug(s)!.name}</a>{/each}</p>{/if}
  </div>
{/snippet}

<style>
  .none { max-width: 460px; } .none h1 { margin-bottom: 10px; } .none > p { margin-bottom: 16px; }
  .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 16px; margin: -8px 0 4px; min-height: 44px; }
  .gap { margin-bottom: 14px; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 14px; }
  .new { margin-left: auto; }
  .msg { min-height: 44px; margin-bottom: 8px; font-weight: 700; }
  .about { margin-bottom: 16px; padding: 12px 14px; border: 1px solid var(--rule); border-radius: 3px; font-size: 13px; line-height: 20px; }
  .about h2 { font-size: 13px; line-height: 20px; }
  .about > h2 + :global(.board) { margin-top: 8px; }
  .about > .more { margin-top: 12px; }
</style>
