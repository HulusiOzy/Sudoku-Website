import { today as localToday } from './daily'
import { puzzleFor, type Puzzle } from './puzzles'
import { boardsFor, pick, shuffled, type Level, type Position } from './sudoku'

export interface DailyPuzzle extends Puzzle {
  day: number
  level: Level
  date: string
}

export async function fetchPuzzle(level: Level): Promise<Puzzle> {
  try {
    const res = await fetch(`/api/puzzle?level=${encodeURIComponent(level)}`, { cache: 'no-store' })
    if (res.ok) {
      const data = (await res.json()) as Partial<Puzzle>
      if (data.puzzle && data.solution) return { puzzle: data.puzzle, solution: data.solution }
    }
  } catch {
    // Fall back to local stand-in pool if API is offline
  }
  return puzzleFor(level)
}

export async function fetchPattern(ids: number[]): Promise<Position | null> {
  try {
    const res = await fetch(`/api/pattern?ids=${ids.join(',')}`, { cache: 'no-store' })
    if (res.ok) {
      const data = (await res.json()) as Partial<Position>
      if (data.puzzle && data.position && data.solution && Array.isArray(data.before) && Array.isArray(data.after)) {
        return {
          id: Number(data.id ?? ids[0]),
          puzzle: data.puzzle,
          position: data.position,
          solution: data.solution,
          before: data.before,
          after: data.after,
        }
      }
    }
  } catch {
    // Fall back to local static positions if API is offline
  }
  const pool = boardsFor(ids)
  return pool.length ? shuffled(pick(pool)) : null
}

export async function fetchDaily(d = new Date()): Promise<DailyPuzzle> {
  const fallback = localToday(d)
  try {
    const res = await fetch(`/api/daily?day=${fallback.day}`, { cache: 'no-store' })
    if (res.ok) {
      const data = (await res.json()) as Partial<DailyPuzzle>
      if (data.puzzle && data.solution && data.level && data.date && data.day) {
        return { day: data.day, level: data.level, date: data.date, puzzle: data.puzzle, solution: data.solution }
      }
    }
  } catch {
    // Fall back to local seeded daily
  }
  return fallback
}

export async function fetchAvailableIds(): Promise<Set<number> | null> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' })
    if (res.ok) {
      const data = (await res.json()) as { availableIds?: number[] }
      if (Array.isArray(data.availableIds)) return new Set(data.availableIds)
    }
  } catch {
    // Offline fallback
  }
  return null
}
