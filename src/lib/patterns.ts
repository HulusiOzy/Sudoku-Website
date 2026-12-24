export interface Pattern {
  slug: string
  name: string
  /** What to look for, in a few words */
  cue: string
  /** Technique ids in the generator (tech_name in solver.blood) */
  ids: number[]
  what: string
  how: string[]
  note?: string
  /** Slugs of related patterns */
  see?: string[]
}
export interface Group { name: string; title: string; items: Pattern[] }

export const groups: Group[] = [
  { name: 'Every puzzle', title: 'Patterns in every puzzle', items: [
    {
      slug: 'naked-single', name: 'Naked single', cue: 'One number left in a cell', ids: [0],
      what: 'A cell where only one number still fits. Every cell needs a number, so the last one left must be it.',
      how: [
        'Pick a cell with plenty of filled neighbours.',
        'Rule out every number already in its row, column and box.',
        'If one number is left, that’s your answer.',
      ],
    },
    {
      slug: 'hidden-single', name: 'Hidden single', cue: 'One place left for a number', ids: [1],
      what: 'A number with only one place left to go. Every row, column and box needs each number exactly once.',
      how: [
        'Pick a number and a box.',
        'See which empty cells are blocked by the same number in their row or column.',
        'If one cell is left, the number goes there.',
      ],
    },
  ] },
  { name: 'Most puzzles', title: 'Patterns in most puzzles', items: [
    {
      slug: 'pointing-pair', name: 'Pointing pair', cue: 'Locked to a line', ids: [2],
      what: 'A number stuck on one line of a box. The box has to use the number somewhere on that line, and a line only gets one.',
      how: [
        'Pick a box and a number.',
        'Check whether all its places in that box sit on one row or column.',
        'Cross that number out along the rest of the line, outside the box.',
      ],
    },
    {
      slug: 'box-and-line', name: 'Box and line', cue: 'Locked to a box', ids: [3],
      what: 'A number stuck in one box of a line. The line has to use the number inside that box, and a box only gets one.',
      how: [
        'Pick a row or column and a number.',
        'Check whether every place left for it is inside one box.',
        'Cross it out from the rest of that box.',
      ],
    },
    {
      slug: 'naked-pair', name: 'Naked pair', cue: 'Two cells, two numbers', ids: [4],
      what: 'Two cells that share the same two numbers. Those two cells use up both numbers, whichever way round they go.',
      how: [
        'Find two cells in one row, column or box with the same two small numbers and nothing else.',
        'Cross both numbers out of every other cell there.',
      ],
      see: ['naked-triple', 'naked-quad'],
    },
    {
      slug: 'hidden-pair', name: 'Hidden pair', cue: 'Two numbers, two cells', ids: [5],
      what: 'Two numbers that only fit in the same two cells. Two numbers need two cells, so there’s no room for anything else.',
      how: [
        'Find two numbers that only fit in the same two cells of a row, column or box.',
        'Cross every other small number out of those two cells.',
      ],
      see: ['hidden-triple', 'hidden-quad'],
    },
    {
      slug: 'naked-triple', name: 'Naked triple', cue: 'Three cells, three numbers', ids: [6],
      what: 'Three cells with only three numbers between them. Three cells and three numbers: the cells use them all up.',
      how: [
        'Find three cells in one row, column or box that use just three different small numbers in total.',
        'Not every cell needs all three.',
        'Cross those numbers out of the other cells there.',
      ],
    },
    {
      slug: 'hidden-triple', name: 'Hidden triple', cue: 'Three numbers, three cells', ids: [7],
      what: 'Three numbers that only fit in the same three cells. Three numbers need three cells, so nothing else fits in them.',
      how: [
        'Find three numbers that only fit in the same three cells of a row, column or box.',
        'Cross every other small number out of those cells.',
      ],
    },
    {
      slug: 'naked-quad', name: 'Naked quad', cue: 'Four cells, four numbers', ids: [8],
      what: 'Four cells with only four numbers between them. Four cells and four numbers: the cells use them all up.',
      how: [
        'Find four cells in one row, column or box that use just four different small numbers in total.',
        'Cross those numbers out of the other cells there.',
      ],
    },
    {
      slug: 'hidden-quad', name: 'Hidden quad', cue: 'Four numbers, four cells', ids: [9],
      what: 'Four numbers that only fit in the same four cells. Four numbers need four cells, so nothing else fits in them.',
      how: [
        'Find four numbers that only fit in the same four cells of a row, column or box.',
        'Cross every other small number out of those cells.',
      ],
    },
  ] },
  { name: 'Hard puzzles', title: 'Patterns in hard puzzles', items: [
    {
      slug: 'x-wing', name: 'X-Wing', cue: 'Two rows, two columns (or Skyscraper / Kite)', ids: [18],
      what: 'One number locked to two places in each of two lines. In a classic X-Wing they form a rectangle; Skyscrapers and 2-String Kites link them through one shared line or box.',
      how: [
        'Pick a number and find two lines where it has only two places left.',
        'Classic X-Wing: if they line up in the same two cross-lines, cross it out of the rest of both cross-lines.',
        'Skyscraper / 2-String Kite: if only one end shares a line or box, cross it out of any cell seeing both far ends.',
      ],
      note: 'Swap rows and columns and it works the same way.',
      see: ['swordfish', 'jellyfish'],
    },
    {
      slug: 'y-wing', name: 'Y-Wing', cue: 'A hinge and two wings', ids: [11],
      what: 'A hinge cell with two wings that share a number. Whichever number the hinge takes, one of the wings is left with the shared one.',
      how: [
        'Find a cell with two small numbers, say 1 and 2. That’s the hinge.',
        'Find two cells it sees: one with 1 and 3, one with 2 and 3.',
        'Cross 3 out of every cell that sees both wings.',
      ],
      see: ['xyz-wing', 'w-wing'],
    },
    {
      slug: 'swordfish', name: 'Swordfish', cue: 'Three rows, three columns', ids: [20],
      what: 'One number, three rows, the same three columns. The three rows use up all three columns between them, or the other way round.',
      how: [
        'Pick a number.',
        'Find three rows where all its places fall in the same three columns. Two or three places per row is fine.',
        'Cross it out of the rest of those columns.',
      ],
      note: 'Swap rows and columns and it works the same way.',
      see: ['x-wing', 'jellyfish'],
    },
    {
      slug: 'xyz-wing', name: 'XYZ-Wing', cue: 'Three cells, one hinge', ids: [13],
      what: 'A Y-Wing where the hinge holds the shared number too. Whatever the hinge turns out to be, one of the three cells has that number.',
      how: [
        'Find a hinge cell with three small numbers, say 1, 2 and 3.',
        'Find two cells it sees: one with 1 and 3, one with 2 and 3.',
        'Cross 3 out of every cell that sees all three.',
      ],
    },
    {
      slug: 'w-wing', name: 'W-Wing', cue: 'Two matching pairs, linked', ids: [12],
      what: 'Two cells with the same two numbers left, linked by a line where one of those numbers has only two places. So at least one of the cells has to be the other number.',
      how: [
        'Find two cells with the same two small numbers, say 1 and 2, that don’t see each other.',
        'Find a line or box where 1 has only two places left, one seen by each of your cells.',
        'Cross 2 out of every cell that sees both of your cells.',
      ],
    },
    {
      slug: 'simple-colouring', name: 'Simple colouring', cue: 'One number, two colours', ids: [22],
      what: 'Colour one number’s places in two colours and look for a clash. One colour is right everywhere and the other is wrong everywhere.',
      how: [
        'Pick a number and find every line or box where it has just two places left.',
        'Join those pairs into a chain and colour them alternately.',
        'If a cell outside the chain sees both colours, cross the number out there. If two cells of one colour see each other, that whole colour is wrong.',
      ],
      see: ['3d-medusa', 'x-cycles'],
    },
    {
      slug: 'rectangle-elimination', name: 'Rectangle elimination', cue: 'A cross and a pair', ids: [19],
      what: 'A number in a cross shape, linked to a pair across the board. Either the box uses that line, or it pushes the pair to its far end. Both rule the cell out.',
      how: [
        'Pick a number and a box where all its places sit on one row and one column.',
        'Find a line elsewhere with only two places for it, where one is lined up with the cross.',
        'Cross the number out where the far end of the pair meets the cross’s other line.',
      ],
    },
    {
      slug: 'chute-remote-pair', name: 'Chute remote pair', cue: 'Two pairs, one band', ids: [10],
      what: 'Two matching pairs, with a number missing next door. The missing number has to sit on one of the pairs’ rows, which forces that pair to be the other number.',
      how: [
        'Take three boxes side by side. Find two cells with the same two small numbers, in different boxes and different rows.',
        'In the third box, look at the three cells on the remaining row.',
        'If one of your two numbers is missing there, cross the other one out of every cell that sees both pairs. It works for stacked boxes too.',
      ],
    },
  ] },
  { name: 'Rare', title: 'Rare patterns', items: [
    {
      slug: 'jellyfish', name: 'Jellyfish', cue: 'Four rows, four columns', ids: [21],
      what: 'One number, four rows, the same four columns. The four rows use up all four columns between them, or the other way round.',
      how: [
        'Pick a number.',
        'Find four rows where all its places fall in the same four columns. Two, three or four places per row is fine.',
        'Cross it out of the rest of those columns.',
      ],
      note: 'Swap rows and columns and it works the same way. Some boards use a finned Jellyfish, where one line spills into an extra box and only cells seeing the fin are ruled out.',
      see: ['x-wing', 'swordfish'],
    },
    {
      slug: 'wxyz-wing', name: 'WXYZ-Wing', cue: 'Four cells, four numbers', ids: [14],
      what: 'Four cells and four numbers, bent around a corner. Without that number, three numbers would have to fill four cells without repeating.',
      how: [
        'Find four cells, spread over one box and one line, with four different small numbers between them.',
        'Check that only one of those numbers has places that don’t all see each other.',
        'Cross that number out of every cell that sees all its places in the group.',
      ],
    },
    {
      slug: 'xy-chain', name: 'XY-Chain', cue: 'Two-number cells in a chain', ids: [23],
      what: 'A chain of two-number cells whose ends match. If the first cell isn’t that number, the chain forces the last one to be.',
      how: [
        'Start at a cell with two small numbers. Step to another two-number cell it sees that shares one of them.',
        'Keep going, always leaving by the other number.',
        'If both ends are left with the same number, cross it out of every cell that sees both ends.',
      ],
    },
    {
      slug: 'x-cycles', name: 'X-Cycles', cue: 'A loop on one number', ids: [25, 26, 28],
      what: 'A loop on one number, stepping between its possible places. The number has to sit at one end of every step.',
      how: [
        'Pick a number and join its places into a loop.',
        'Alternate between lines or boxes where it has only two places and ones where it has more. Cells that share a box and a line can count as one place.',
        'If the loop closes neatly, cross the number out of the rest of every line that had more.',
        'If two “only two places” steps meet in a cell, the number goes there. If two of the others meet, it can’t.',
      ],
    },
    {
      slug: '3d-medusa', name: '3D Medusa', cue: 'Many numbers, two colours', ids: [24],
      what: 'Simple colouring across several numbers at once. One of the two colours is right everywhere it appears.',
      how: [
        'Start as in simple colouring.',
        'Also join the two small numbers inside any cell that has only two.',
        'Colour the whole web alternately, then look for a clash.',
      ],
    },
    {
      slug: 'als-xz', name: 'ALS-XZ', cue: 'Two almost locked sets', ids: [15, 38],
      what: 'Two nearly full groups that lean on each other. Only one group can keep the first number. The other then locks and has to use the second.',
      how: [
        'Find a group of cells in one line or box with one more small number than it has cells. Then find a second group like it.',
        'Look for a number they share whose places in one group all see its places in the other.',
        'Cross out any other number they share, from cells that see all its places in both groups.',
      ],
    },
    {
      slug: 'fireworks', name: 'Fireworks', cue: 'A corner and two arms', ids: [16],
      what: 'Three numbers held by a corner and two arms. Each of the three numbers has to use one of those three cells.',
      how: [
        'Pick a cell and look along its row and column, outside its box.',
        'Find three numbers that have only the same one place left along each arm.',
        'Cross everything else out of the corner and the two arm cells.',
      ],
    },
    {
      slug: 'twinned-xy-chains', name: 'Twinned XY-Chains', cue: 'Six cells, six numbers', ids: [17],
      what: 'Six cells in a rectangle that share six numbers. Six cells and six numbers: every one gets used inside the rectangle.',
      how: [
        'Find two rows and three columns whose six crossing cells hold just six different small numbers.',
        'Check that each number is tied to one row or column of the six.',
        'Cross it out of the rest of that row or column.',
      ],
    },
    {
      slug: 'inference-chains', name: 'Inference chains', cue: 'If not this, then that', ids: [29, 30, 31, 32, 33],
      what: 'A chain of “if not this, then that” across any numbers. Either the start is right or the end is, so anything that clashes with both can go.',
      how: [
        'Start with a small number and suppose it’s wrong.',
        'Follow what that forces, step by step, until something must be right.',
        'Cross out anything that clashes with both the start and the end.',
      ],
    },
    {
      slug: 'sk-loop', name: 'SK Loop', cue: 'A ring of sixteen cells', ids: [27],
      what: 'Sixteen cells around four boxes, locked in a ring. The ring has exactly as many numbers as cells, so every link is used.',
      how: [
        'Find four boxes in a rectangle with filled cells in matching spots.',
        'Look at the cells beside and above each filled cell. All eight pairs have to link up through shared numbers.',
        'Cross each shared number out of the rest of the line or box it links.',
      ],
    },
    {
      slug: 'finned-x-wing', name: 'Finned X-Wing', cue: 'An X-Wing with an extra corner', ids: [39],
      what: 'An X-Wing with one or two extra places in one corner box. Either the X-Wing works as usual or the extra places hold the number, so anything that sees both can go.',
      how: [
        'Look for an X-Wing where one line has one or two extra places inside a single box.',
        'Cross the number out of cells in that same box along the X-Wing’s other line.',
      ],
      see: ['x-wing', 'finned-swordfish'],
    },
    {
      slug: 'finned-swordfish', name: 'Finned Swordfish', cue: 'A Swordfish with an extra corner', ids: [40],
      what: 'A Swordfish with extra places tucked inside one box. Either the Swordfish or those extra places hold the number.',
      how: [
        'Look for a Swordfish where one base line spills into one box on the side.',
        'Cross the number out of the Swordfish’s cover lines inside that box.',
      ],
      see: ['swordfish', 'franken-swordfish'],
    },
    {
      slug: 'franken-swordfish', name: 'Franken Swordfish', cue: 'Rows, columns and boxes mixed', ids: [41],
      what: 'A Swordfish that mixes boxes in with its rows or columns. Three separate groups still have to use up three covering groups.',
      how: [
        'Pick a number and find three non-overlapping rows and boxes whose places all lie inside three columns and boxes.',
        'Cross the number out of the rest of those covering groups.',
      ],
      see: ['swordfish', 'finned-swordfish'],
    },
    {
      slug: 'pattern-overlay', name: 'Pattern overlay', cue: 'Every way one number can fit', ids: [42],
      what: 'Test every valid way to place all nine copies of one number on the board. Any cell that never gets used can’t hold it.',
      how: [
        'Pick a number with few places left across the rows.',
        'Trace every complete way nine of it can sit without clashing.',
        'Cross it out of any cell that shows up in none of them.',
      ],
    },
    {
      slug: 'death-blossom', name: 'Death blossom', cue: 'A stem and its locked petals', ids: [47],
      what: 'One stem cell linked to an almost locked group for each of its numbers. Whichever number the stem takes, its matching group locks onto the shared target.',
      how: [
        'Find a stem cell with two or three small numbers.',
        'For each number, find an almost locked group whose places for that number all see the stem.',
        'If every group shares another number, cross it out of cells that see all its places across the groups.',
      ],
      see: ['als-xz'],
    },
    {
      slug: 'aligned-pair-exclusion', name: 'Aligned pair exclusion', cue: 'Two cells in one line, checked together', ids: [43],
      what: 'Two cells in the same line or box whose allowed combinations all clash with nearby almost locked sets. Any number that appears in no valid pair can go.',
      how: [
        'Pick two empty cells that share a line or box.',
        'Check every valid pair of numbers they could hold without clashing with nearby two- or three-number cells.',
        'If one number never survives in a cell across any valid pair, cross it out there.',
      ],
    },
    {
      slug: 'sue-de-coq', name: 'Sue-de-Coq', cue: 'A box-line intersection split two ways', ids: [46],
      what: 'Two or three cells where a box meets a line, split between a helper cell in the box and one in the line so every number is spoken for.',
      how: [
        'Find two or three cells in one box-line intersection with extra numbers.',
        'Match those numbers against a cell in the rest of that box and a cell in the rest of that line.',
        'Cross the box’s numbers out of the rest of the box, and the line’s numbers out of the rest of the line.',
      ],
    },
    {
      slug: 'exocet', name: 'Exocet', cue: 'Two base cells mirroring two targets', ids: [44, 45],
      what: 'Two base cells in one box whose numbers are forced into two matching target cells across the same band or stack.',
      how: [
        'Find two base cells in a mini-line holding three or four numbers.',
        'Check that the cross-lines restrict those numbers so two target cells in the other two boxes must mirror the base.',
        'Cross any non-base numbers out of the target cells.',
      ],
    },
    {
      slug: 'bowmans-bingo', name: 'Bowman’s Bingo', cue: 'Deep single-step contradiction', ids: [48],
      what: 'Follow one candidate through singles until the board hits a dead end. Anything that forces a contradiction can’t be right.',
      how: [
        'Pick a small number and suppose it’s right.',
        'Chase every single it forces across the board.',
        'If a cell ends up with no candidates left or two copies clash in a unit, cross out the starting number.',
      ],
    },
    {
      slug: 'forcing-chains', name: 'Forcing chains', cue: 'Every choice leads to the same result', ids: [34, 35, 36, 37],
      what: 'Follow each option for a cell or number to see what it forces. If every path agrees on a placement or rules out the same number, it’s true.',
      how: [
        'Pick a cell or pair with two options.',
        'Trace the singles each option forces across the board.',
        'Keep any placement or crossing-out that happens on every branch, or rule out any branch that hits a dead end.',
      ],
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
