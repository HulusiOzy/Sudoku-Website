import type { Level } from './sudoku'

export interface Player { name: string; you?: boolean; host?: boolean; filled: number; secs?: number; away?: boolean }
export interface Room {
  id: string; level: Level; custom: boolean; state: 'open' | 'racing' | 'over'
  now: number; starts?: number; ends?: number; cells?: number; puzzle?: string; players: Player[]
}
export interface Hourly {
  id?: string; level: Level; state: 'open' | 'racing' | 'over' | 'closed'; people: number; starts?: number; ends?: number
  /** Which cells start filled in, as x and dot. The numbers themselves stay secret until you're playing. */
  board?: string; cells?: number; players?: Player[]
}
export interface Listing { now: number; next: number; seats: number; hourly: Hourly[] }

const OFFLINE = 'Can’t reach the tournaments right now. Try again in a minute.'

async function call<T>(path: string, body?: object): Promise<T> {
  let res: Response, data: unknown
  try {
    res = await fetch(`/api/tournaments${path}`, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' })
    data = await res.json()
  } catch { throw new Error(OFFLINE) }
  if (!res.ok) throw new Error((data as { error?: string }).error ?? OFFLINE)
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
  return now < list.next && list.hourly.every((h) => h.state !== 'open' || now < (h.starts ?? 0)) ? { ...list, now } : null
}

interface Joined { token: string; room?: Room }
/** Tournaments just made here. The server seats you in the same reply, so the lobby can open at once. */
const made = new Map<string, Joined>()
export async function create(level: string) {
  const { id, token, room } = await call<{ id: string } & Partial<Joined>>('', { level, join: true })
  if (token) made.set(id, { token, room })
  return id
}

/* The seat is remembered for this tab only, so a refresh keeps it and a second tab is a second person. */
const remember = (id: string, token: string) => { try { sessionStorage.setItem(`seat-${id}`, token) } catch { /* fine without */ } }
const remembered = (id: string) => { try { return sessionStorage.getItem(`seat-${id}`) ?? '' } catch { return '' } }

/** A clock that ticks along with the server's */
export class Ticker {
  now = $state(Date.now())
  private ahead = 0
  private h = setInterval(() => (this.now = Date.now() + this.ahead), 200)
  set(server: number) { this.ahead = server - Date.now(); this.now = server }
  stop() { clearInterval(this.h) }
}
export const until = (now: number, then = 0) => Math.max(0, Math.ceil((then - now) / 1000))

/** Your seat in one tournament, kept up to date by the server */
export class Seat {
  room = $state.raw<Room | null>(null)
  error = $state('')
  lost = $state(false)
  clock = new Ticker()
  private token = ''
  private events: EventSource | null = null
  private closed = false
  private sending = false
  private latest = ''

  constructor(readonly id: string) {
    const mine = made.get(id)
    made.delete(id)
    if (mine) this.sit(mine)
    else this.join()
  }

  private sit({ token, room }: Joined) {
    this.token = token
    remember(this.id, token)
    if (this.closed) return
    if (room) this.update(room)
    this.listen()
  }
  private update(room: Room) { this.room = room; this.lost = false; this.clock.set(room.now) }

  private async join() {
    try {
      this.sit(await call<Joined>(`/${this.id}/join`, { token: remembered(this.id) }))
    } catch (e) { this.error = (e as Error).message }
  }
  private listen() {
    const es = (this.events = new EventSource(`/api/tournaments/${this.id}/events?token=${this.token}`))
    es.onmessage = (e) => this.update(JSON.parse(e.data) as Room)
    es.onerror = () => {
      this.lost = true
      if (es.readyState !== EventSource.CLOSED || this.closed) return // It reconnects by itself
      if (this.room?.state === 'over') { this.lost = false; return }
      setTimeout(() => { if (!this.closed) this.join() }, 2000)
    }
  }
  async start() { try { await call(`/${this.id}/start`, { token: this.token }) } catch (e) { this.error = (e as Error).message } }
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
  async leave() { this.close(); try { await call(`/${this.id}/leave`, { token: this.token }) } catch { /* gone either way */ } }
}
