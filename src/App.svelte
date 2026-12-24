<script lang="ts">
  import { pattern } from './lib/patterns'
  import { LEVELS, type Level } from './lib/sudoku'
  import Alone from './screens/Alone.svelte'
  import Home from './screens/Home.svelte'
  import Lobby from './screens/Lobby.svelte'
  import New from './screens/New.svelte'
  import Patterns from './screens/Patterns.svelte'
  import Practise from './screens/Practise.svelte'
  import Race from './screens/Race.svelte'
  import Races from './screens/Races.svelte'
  import Rules from './screens/Rules.svelte'

  let hash = $state(location.hash)
  const [page, what, more] = $derived(hash.replace(/^#\/?/, '').split('/'))
  const level = $derived(LEVELS.find((l) => l.id === what)?.id as Level | undefined)
  const p = $derived(pattern(what))
</script>

<svelte:window onhashchange={() => { hash = location.hash; scrollTo(0, 0) }} />

<div class="page">
  {#key hash}
    {#if page === 'rules'}<Rules />
    {:else if page === 'play' && (level || p)}<Alone {level} pattern={p} />
    {:else if page === 'play'}<New />
    {:else if page === 'daily'}<Alone daily />
    {:else if page === 'patterns'}<Patterns />
    {:else if page === 'races'}<Races />
    {:else if page === 'pattern' && p}<Practise pattern={p} />
    {:else if page === 'race' && level && more === 'play'}<Race {level} />
    {:else if page === 'race' && level}<Lobby {level} />
    {:else}<Home />{/if}
  {/key}
</div>
