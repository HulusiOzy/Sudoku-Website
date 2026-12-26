import { prefs } from './prefs.svelte'
import type { Level } from './sudoku'

export interface Player { name: string; you?: boolean; host?: boolean; filled: number; secs?: number; away?: boolean }
export interface Room {
  id: string; level: Level; custom: boolean; state: 'open' | 'racing' | 'over'
  /** How long it lasts, in minutes. Only custom ones say. */
  mins?: number
  now: number; starts?: number; ends?: number; cells?: number; puzzle?: string; players: Player[]
}
export interface Hourly {
  id?: string; level: Level; custom?: boolean; state: 'open' | 'racing' | 'over' | 'closed'; people: number; mins?: number; starts?: number; ends?: number
  /** Shape (x and .) while open so the numbers stay secret; the initial board once racing. */
  board?: string; cells?: number; players?: Player[]
}
export interface Listing { now: number; next: number; seats: number; hourly: Hourly[]; custom?: Hourly[] }

const OFFLINE = 'Can’t reach the tournaments right now. Try again in a minute.'

class ApiError extends Error {
  constructor(message: string, readonly status?: number) { super(message) }
}

async function call<T>(path: string, body?: object): Promise<T> {
  let res: Response, data: unknown
  try {
    res = await fetch(`/api/tournaments${path}`, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' })
    data = await res.json()
  } catch { throw new ApiError(OFFLINE) }
  if (!res.ok) throw new ApiError((data as { error?: string }).error ?? OFFLINE, res.status)
  return data as T
}
let last: { list: Listing; at: number } | null = null
export async function listing() {
  const list = await call<Listing>('')
  last = { list, at: Date.now() }
  return list
}
/** The last list we were sent, to show while a new one is on its way. Null once anything in it has moved on. */
export function lastListing(): Listing | null {
  if (!last) return null
  const { list, at } = last, now = list.now + Date.now() - at
  const all = [...list.hourly, ...(list.custom ?? [])]
  return now < list.next && all.every((h) => (h.state !== 'open' || !h.starts || now < h.starts) && (h.state !== 'racing' || !h.ends || now < h.ends)) ? { ...list, now } : null
}

interface Joined { token: string; room?: Room }
/** Tournaments just made here. The server seats you in the same reply, so the lobby can open at once. */
const made = new Map<string, Joined>()
export async function create(level: string, mins: number) {
  const { id, token, room } = await call<{ id: string } & Partial<Joined>>('', { level, mins, join: true, name: prefs.name })
  if (token) made.set(id, { token, room })
  return id
}

/* The seat is remembered for this tab only, so a refresh keeps it and a second tab is a second person. */
const remember = (id: string, token: string) => { try { sessionStorage.setItem(`seat-${id}`, token) } catch { /* fine without */ } }
const remembered = (id: string) => { try { return sessionStorage.getItem(`seat-${id}`) ?? '' } catch { return '' } }

/* A copy that outlasts the tab, so you can come back to a long match by its link. It's only used once joining
   normally has failed, which is what keeps a second tab a second person. */
interface Kept { token: string; at: number; v?: number[]; n?: number[] }
const KEPT = 'matches', DAY = 864e5
function kept(): Record<string, Kept> {
  try {
    const all = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Record<string, Kept>
    return Object.fromEntries(Object.entries(all).filter(([, k]) => k?.at > Date.now() - 2 * DAY))
  } catch { return {} }
}
function keep(id: string, k: Omit<Kept, 'at'> | null) {
  const all = kept()
  if (k) all[id] = { ...k, at: Date.now() }
  else delete all[id]
  try { localStorage.setItem(KEPT, JSON.stringify(all)) } catch { /* fine without */ }
}

/** 90 is 1 hour 30 minutes */
export function lasting(mins: number) {
  const some = (n: number, what: string) => (n ? `${n} ${what}${n === 1 ? '' : 's'}` : '')
  return [some(Math.floor(mins / 60), 'hour'), some(mins % 60, 'minute')].filter(Boolean).join(' ')
}

/** A clock that ticks along with the server's */
export class Ticker {
  now = $state(Date.now())
  private ahead = 0
  private h = setInterval(() => (this.now = Date.now() + this.ahead), 200)
  set(server: number) { this.ahead = server - Date.now(); this.now = server }
  stop() { clearInterval(this.h) }
}
export const until = (now: number, then = 0) => Math.max(0, Math.ceil((then - now) / 1000))

/** Your seat in one tournament, kept up to date by the server (or watching read-only) */
export class Seat {
  room = $state.raw<Room | null>(null)
  error = $state('')
  notice = $state('')
  watching = $state(false)
  joining = $state(false)
  lost = $state(false)
  clock = new Ticker()
  private token = ''
  private events: EventSource | null = null
  private closed = false
  private sending = false
  private latest = ''

  constructor(readonly id: string, watch = false) {
    const mine = made.get(id)
    made.delete(id)
    if (watch) this.watch()
    else if (mine) this.sit(mine)
    else this.join()
  }

  private sit({ token, room }: Joined) {
    this.token = token
    this.watching = false
    this.notice = ''
    remember(this.id, token)
    if (kept()[this.id]?.token !== token) keep(this.id, { token })
    if (this.closed) return
    if (room) this.update(room)
    this.listen()
  }
  private update(room: Room) { this.room = room; this.lost = false; this.clock.set(room.now) }

  private async join() {
    const join = (token: string) => call<Joined>(`/${this.id}/join`, { token, name: prefs.name })
    const mine = remembered(this.id), old = kept()[this.id]?.token
    try {
      this.sit(await join(mine).catch((e) => { if (old && old !== mine) return join(old); throw e }))
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        this.notice = e.message
        this.watch()
      } else {
        this.error = (e as Error).message
      }
    }
  }
  private async watch() {
    this.watching = true
    try {
      const room = await call<Room>(`/${this.id}`)
      if (this.closed || !this.watching) return
      this.update(room)
      this.listen()
    } catch (e) {
      if (!this.closed) this.error = (e as Error).message
    }
  }
  async joinNow() {
    if (this.joining || this.closed) return
    this.joining = true
    this.notice = ''
    const join = (token: string) => call<Joined>(`/${this.id}/join`, { token, name: prefs.name })
    const mine = remembered(this.id), old = kept()[this.id]?.token
    try {
      const joined = await join(mine).catch((e) => { if (old && old !== mine) return join(old); throw e })
      this.events?.close()
      this.events = null
      this.joining = false
      try { history.replaceState(null, '', `#/tournament/${this.id}`) } catch { /* ignore */ }
      this.sit(joined)
    } catch (e) {
      this.joining = false
      this.notice = (e as Error).message
    }
  }
  /** Joining again with your own seat only updates the name on it */
  async rename() {
    if (!this.token || this.watching || this.closed) return
    try {
      const { room } = await call<Joined>(`/${this.id}/join`, { token: this.token, name: prefs.name })
      if (room && !this.closed) this.update(room)
    } catch { /* the old name stays until the next refresh */ }
  }
  private listen() {
    this.events?.close()
    const url = this.token ? `/api/tournaments/${this.id}/events?token=${this.token}` : `/api/tournaments/${this.id}/events`
    const es = (this.events = new EventSource(url))
    es.onmessage = (e) => this.update(JSON.parse(e.data) as Room)
    es.onerror = () => {
      this.lost = true
      if (es.readyState !== EventSource.CLOSED || this.closed) return // It reconnects by itself
      if (this.room?.state === 'over') { this.lost = false; return }
      setTimeout(() => { if (!this.closed) (this.watching ? this.watch() : this.join()) }, 2000)
    }
  }
  async start() { try { await call(`/${this.id}/start`, { token: this.token }) } catch (e) { this.error = (e as Error).message } }
  /** Your board, saved here as you go, so a refresh or coming back later doesn't cost you it */
  save(v: number[], n: number[]) {
    try { sessionStorage.setItem(`board-${this.id}`, JSON.stringify({ v, n })) } catch { /* fine without */ }
    keep(this.id, { token: this.token, v, n })
  }
  saved(): { v: number[]; n: number[] } | null {
    let s: { v?: number[]; n?: number[] } | null = null
    try { s = JSON.parse(sessionStorage.getItem(`board-${this.id}`) ?? 'null') } catch { /* unreadable */ }
    const k = kept()[this.id]
    if (!s && k?.token === this.token) s = k
    return s?.v?.length === 81 && s.n?.length === 81 ? { v: s.v, n: s.n } : null
  }
  /** Sends the newest board. While one is on its way, only the latest change waits. */
  async board(grid: string) {
    this.latest = grid
    if (this.sending) return
    this.sending = true
    while (this.latest) {
      const next = this.latest
      this.latest = ''
      try { await call(`/${this.id}/board`, { token: this.token, grid: next }) } catch {
        if (this.room?.state !== 'racing' || this.closed) break
        this.latest ||= next
        await new Promise((r) => setTimeout(r, 1000))
      }
    }
    this.sending = false
  }
  /** Leaving the page keeps the seat for a moment, in case it was a refresh */
  close() { this.closed = true; this.events?.close(); this.clock.stop() }
  async leave() { this.close(); keep(this.id, null); try { await call(`/${this.id}/leave`, { token: this.token }) } catch { /* gone either way */ } }
}
