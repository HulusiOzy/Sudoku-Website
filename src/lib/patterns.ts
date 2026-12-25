export interface Pattern {
  slug: string
  name: string
  /** What to look for, in a few words */
  cue: string
  /** Technique ids in the generator (tech_name in solver.blood) */
  ids: number[]
  what: string
  /** What’s different from the picture lesson on boards with this technique id */
  kinds?: Record<number, string>
  /** Slugs of related patterns */
  see?: string[]
}
export interface Group { name: string; title: string; items: Pattern[] }

export const groups: Group[] = [
  { name: 'Every puzzle', title: 'Patterns in every puzzle', items: [
    {
      slug: 'naked-single', name: 'Naked single', cue: 'One number left in a cell', ids: [0],
      what: 'A cell where only one number still fits.',
    },
    {
      slug: 'hidden-single', name: 'Hidden single', cue: 'One place left for a number', ids: [1],
      what: 'A number with only one place left in a row, column or box.',
    },
  ] },
  { name: 'Most puzzles', title: 'Patterns in most puzzles', items: [
    {
      slug: 'pointing-pair', name: 'Pointing pair', cue: 'Locked to a line', ids: [2],
      what: 'A number whose only places in a box are all on one row or column.',
    },
    {
      slug: 'box-and-line', name: 'Box and line', cue: 'Locked to a box', ids: [3],
      what: 'A number whose only places on a row or column are all in one box.',
    },
    {
      slug: 'naked-pair', name: 'Naked pair', cue: 'Two cells, two numbers', ids: [4],
      what: 'Two cells in one row, column or box with the same two small numbers and nothing else.',
      see: ['naked-triple', 'naked-quad'],
    },
    {
      slug: 'hidden-pair', name: 'Hidden pair', cue: 'Two numbers, two cells', ids: [5],
      what: 'Two numbers that can only go in the same two cells of a row, column or box.',
      see: ['hidden-triple', 'hidden-quad'],
    },
    {
      slug: 'naked-triple', name: 'Naked triple', cue: 'Three cells, three numbers', ids: [6],
      what: 'Three cells in one row, column or box with only three different small numbers between them.',
    },
    {
      slug: 'hidden-triple', name: 'Hidden triple', cue: 'Three numbers, three cells', ids: [7],
      what: 'Three numbers that can only go in the same three cells of a row, column or box.',
    },
    {
      slug: 'naked-quad', name: 'Naked quad', cue: 'Four cells, four numbers', ids: [8],
      what: 'Four cells in one row, column or box with only four different small numbers between them.',
    },
    {
      slug: 'hidden-quad', name: 'Hidden quad', cue: 'Four numbers, four cells', ids: [9],
      what: 'Four numbers that can only go in the same four cells of a row, column or box.',
    },
  ] },
  { name: 'Hard puzzles', title: 'Patterns in hard puzzles', items: [
    {
      slug: 'x-wing', name: 'X-Wing', cue: 'Two rows, two columns (or Skyscraper / Kite)', ids: [18],
      what: 'One number that has just two places in each of two lines, where those places line up.',
      see: ['swordfish', 'jellyfish'],
    },
    {
      slug: 'y-wing', name: 'Y-Wing', cue: 'A hinge and two wings', ids: [11],
      what: 'Three cells with two small numbers each: a hinge with 1 and 2, and two wings with 1 3 and 2 3.',
      see: ['xyz-wing', 'w-wing'],
    },
    {
      slug: 'swordfish', name: 'Swordfish', cue: 'Three rows, three columns', ids: [20],
      what: 'One number whose places in three rows are all in the same three columns.',
      see: ['x-wing', 'jellyfish'],
    },
    {
      slug: 'xyz-wing', name: 'XYZ-Wing', cue: 'Three cells, one hinge', ids: [13],
      what: 'A Y-Wing whose hinge has the shared number too: a hinge with 1 2 3, and wings with 1 3 and 2 3.',
    },
    {
      slug: 'w-wing', name: 'W-Wing', cue: 'Two matching pairs, linked', ids: [12],
      what: 'Two cells with the same two small numbers, say 1 and 2, linked by a line or box where 1 has just two places.',
    },
    {
      slug: 'simple-colouring', name: 'Simple colouring', cue: 'One number, two colours', ids: [22],
      what: 'A chain of places for one number, coloured in two colours so that one colour is all right and the other is all wrong.',
      see: ['3d-medusa', 'x-cycles'],
    },
    {
      slug: 'rectangle-elimination', name: 'Rectangle elimination', cue: 'A cross and a pair', ids: [19],
      what: 'One number, and a cell that would leave a whole box without it.',
    },
    {
      slug: 'chute-remote-pair', name: 'Chute remote pair', cue: 'Two pairs, one band', ids: [10],
      what: 'Two cells with the same two small numbers, say 1 and 2, in a row of three boxes, and a third box that’s missing one of them in the right spot.',
    },
  ] },
  { name: 'Rare', title: 'Rare patterns', items: [
    {
      slug: 'jellyfish', name: 'Jellyfish', cue: 'Four rows, four columns', ids: [21],
      what: 'One number whose places in four rows are all in the same four columns.',
      see: ['x-wing', 'swordfish'],
    },
    {
      slug: 'wxyz-wing', name: 'WXYZ-Wing', cue: 'Four cells, four numbers', ids: [14],
      what: 'Four cells with four small numbers between them, where only one number’s places don’t all see each other.',
      kinds: {
        14: 'Yours might be mixed up differently, or have a 4 in the yellow cell too. The trick is the same: four cells, four numbers, and one number that always ends up somewhere in them.',
      },
    },
    {
      slug: 'xy-chain', name: 'XY-Chain', cue: 'Two-number cells in a chain', ids: [23],
      what: 'A chain of cells with two small numbers each, where both ends have the same number to spare.',
    },
    {
      slug: 'x-cycles', name: 'X-Cycles', cue: 'A loop on one number', ids: [25, 26, 28],
      what: 'A loop on one number whose places go right, wrong, right, wrong all the way round.',
      kinds: {
        26: 'This board’s circle has one odd spot in it. Say it’s the number, or say it isn’t, and go round. One of those won’t work.',
        28: 'On this board, two or three cells in a line inside one box can count as one spot.',
      },
    },
    {
      slug: '3d-medusa', name: '3D Medusa', cue: 'Many numbers, two colours', ids: [24],
      what: 'Simple colouring with several numbers at once. One of the two colours is right everywhere.',
    },
    {
      slug: 'als-xz', name: 'ALS-XZ', cue: 'Two almost locked sets', ids: [15, 38],
      what: 'Two groups of cells that each have one small number too many, and share a number only one of them can have.',
      kinds: {
        38: 'The teams on this board are bigger, or there are three of them.',
      },
    },
    {
      slug: 'fireworks', name: 'Fireworks', cue: 'A corner and two arms', ids: [16],
      what: 'Three numbers that each need one of the same three cells: a corner, one cell along its row and one down its column.',
    },
    {
      slug: 'twinned-xy-chains', name: 'Twinned XY-Chains', cue: 'Six cells, six numbers', ids: [17],
      what: 'Six cells where two rows cross three columns, with only six small numbers between them.',
    },
    {
      slug: 'inference-chains', name: 'Inference chains', cue: 'If not this, then that', ids: [29, 30, 31, 32, 33],
      what: 'A chain of “if this is wrong, that’s right” that proves one of its two ends is right.',
      kinds: {
        30: 'On this board, two or three cells in a line inside one box can count as one domino.',
        31: 'On this board, one domino is a little team of cells. Take away one of its numbers and it has to use all the others.',
        32: 'On this board, one domino is four cells in a rectangle with the same two numbers. If that’s all they had, you could swap them and the puzzle would have two answers. So one of the extra numbers must be right.',
        33: 'On this board, one domino is a whole small pattern. If one part of it is wrong, another part has to be right.',
      },
    },
    {
      slug: 'sk-loop', name: 'SK Loop', cue: 'A ring of sixteen cells', ids: [27],
      what: 'A ring of eight pairs of cells around four boxes, with just enough numbers to fill it.',
    },
    {
      slug: 'finned-x-wing', name: 'Finned X-Wing', cue: 'An X-Wing with an extra corner', ids: [39],
      what: 'An X-Wing with one or two extra places, all in the same box as one corner.',
      kinds: {
        39: 'Sometimes the corner next to the extra one is missing. It still works.',
      },
      see: ['x-wing', 'finned-swordfish'],
    },
    {
      slug: 'finned-swordfish', name: 'Finned Swordfish', cue: 'A Swordfish with an extra corner', ids: [40],
      what: 'A Swordfish with extra places, all in one box next to a corner.',
      kinds: {
        40: 'Sometimes the corner next to the extra one is missing. It still works.',
      },
      see: ['swordfish', 'franken-swordfish'],
    },
    {
      slug: 'franken-swordfish', name: 'Franken Swordfish', cue: 'Rows, columns and boxes mixed', ids: [41],
      what: 'A Swordfish where boxes can stand in for rows or columns.',
      see: ['swordfish', 'finned-swordfish'],
    },
    {
      slug: 'pattern-overlay', name: 'Pattern overlay', cue: 'Every way one number can fit', ids: [42],
      what: 'Every way to place all nine copies of one number, compared with each other.',
    },
    {
      slug: 'death-blossom', name: 'Death blossom', cue: 'A stem and its locked petals', ids: [47],
      what: 'A stem cell, and for each of its small numbers a group that has one number too many.',
      see: ['als-xz'],
    },
    {
      slug: 'aligned-pair-exclusion', name: 'Aligned pair exclusion', cue: 'Two cells in one line, checked together', ids: [43],
      what: 'Two cells, and a list of every pair of numbers they could hold together.',
    },
    {
      slug: 'sue-de-coq', name: 'Sue-de-Coq', cue: 'A box-line intersection split two ways', ids: [46],
      what: 'Two or three cells where a box and a line cross, plus a helper cell on the line and another in the box.',
    },
    {
      slug: 'exocet', name: 'Exocet', cue: 'Two base cells mirroring two targets', ids: [44, 45],
      what: 'Two base cells in one box whose two numbers must turn up again in two target cells, one in each box alongside.',
      kinds: {
        45: 'This board has two of these at once, sharing the same numbers.',
      },
    },
    {
      slug: 'bowmans-bingo', name: 'Bowman’s Bingo', cue: 'Deep single-step contradiction', ids: [48],
      what: 'The last resort: suppose a small number is right, and keep solving until something breaks.',
    },
    {
      slug: 'forcing-chains', name: 'Forcing chains', cue: 'Every choice leads to the same result', ids: [34, 35, 36, 37],
      what: 'Try every option for one thing, and keep what happens every time.',
      kinds: {
        34: 'On this board, pick one small number. Try it being right, then try it being wrong.',
        35: 'On this board, just try one small number. It breaks the puzzle, so cross it out.',
        36: 'On this board, try every number in one cell, just like in the picture.',
        37: 'On this board, pick a number and try every place it can go in one row, column or box.',
      },
    },
  ] },
]
export const patterns = groups.flatMap((g) => g.items)
export const pattern = (slug: string) => patterns.find((p) => p.slug === slug)

/** How each name reads inside a sentence: "an X-Wing", "the naked pair", "simple colouring" */
const singular: Record<string, string> = { 'x-cycles': 'X-Cycle', 'inference-chains': 'inference chain', 'forcing-chains': 'forcing chain' }
const uncounted = ['box-and-line', 'simple-colouring', 'rectangle-elimination', '3d-medusa', 'als-xz', 'fireworks', 'twinned-xy-chains', 'pattern-overlay', 'aligned-pair-exclusion', 'sue-de-coq', 'bowmans-bingo']
export function wording(p: Pattern) {
  const noun = singular[p.slug] ?? (/^(X|Y|W|3|ALS|SK|Franken|Sue|Bowman)/.test(p.name) ? p.name : p.name[0].toLowerCase() + p.name.slice(1))
  const some = uncounted.includes(p.slug) ? noun : `${/^(X-|XY|SK|[aeiou])/i.test(noun) ? 'an' : 'a'} ${noun}`
  return { noun, some, is: /^(fireworks|twinned)/.test(noun) ? 'are' : 'is' }
}
