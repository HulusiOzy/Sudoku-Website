import made from '../data/puzzles.json'
import { grade } from './find'
import { pick, positions, shuffled, type Level, type Rnd } from './sudoku'

/* Stand-ins until the server hands out puzzles: a few hundred from the generator, graded with
   find.ts and shuffled. Hard ones are the practice boards that need more than pairs and triples. */
export interface Puzzle { puzzle: string; solution: string }
let hard: Puzzle[] | undefined

export function puzzleFor(level: Level, rnd: Rnd = Math.random): Puzzle {
  const pool: Puzzle[] = level === 'hard' ? (hard ??= positions.filter((p) => grade(p.puzzle) === 'hard')) : made[level]
  const p = shuffled({ ...pick(pool, rnd), id: 0, position: '', before: [], after: [] }, rnd)
  if (level !== 'easy') return p
  // Easy ones get a dozen extra numbers, so there's always an obvious next step.
  const cells = [...p.puzzle], open = cells.flatMap((c, i) => (c === '.' ? [i] : []))
  for (let k = 0; k < 12; k++) { const [i] = open.splice(Math.floor(rnd() * open.length), 1); cells[i] = p.solution[i] }
  return { ...p, puzzle: cells.join('') }
}
