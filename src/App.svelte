<script lang="ts">
  import { pattern } from './lib/patterns'
  import { LEVELS, type Level } from './lib/sudoku'
  import Alone from './screens/Alone.svelte'
  import Daily from './screens/Daily.svelte'
  import Home from './screens/Home.svelte'
  import New from './screens/New.svelte'
  import Patterns from './screens/Patterns.svelte'
  import Practise from './screens/Practise.svelte'
  import Rules from './screens/Rules.svelte'
  import Tournament from './screens/Tournament.svelte'
  import Tournaments from './screens/Tournaments.svelte'

  let hash = $state(location.hash)
  const [page, what] = $derived(hash.replace(/^#\/?/, '').split('/'))
  const level = $derived(LEVELS.find((l) => l.id === what)?.id as Level | undefined)
  const p = $derived(pattern(what))
</script>

<svelte:window onhashchange={() => { hash = location.hash; scrollTo(0, 0) }} />

<div class="page">
  {#key hash}
    {#if page === 'rules'}<Rules />
    {:else if page === 'play' && (level || p)}<Alone {level} pattern={p} />
    {:else if page === 'play'}<New />
    {:else if page === 'daily'}<Daily level={level ?? 'easy'} />
    {:else if page === 'patterns'}<Patterns />
    {:else if page === 'pattern' && p}<Practise pattern={p} />
    {:else if page === 'tournaments'}<Tournaments />
    {:else if page === 'tournament' && what}<Tournament id={what} />
    {:else if page === 'watch' && what}<Tournament id={what} watch />
    {:else}<Home />{/if}
  {/key}
</div>
