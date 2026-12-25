/** Picture lessons: a tiny board and one short sentence at a time. Cells are 'row column', counted from 0. */
export interface Step {
  say: string
  /** Cells to look at, in yellow, blue or green */
  yellow?: string[]
  blue?: string[]
  green?: string[]
  /** Whole rows, columns or boxes to tint: r4, c4, b4 */
  tint?: string[]
  /** Numbers to try out or put in, as cell:number */
  put?: string[]
  /** Small numbers to cross out, as cell:number */
  out?: string[]
}
/** '=5' is a filled cell, '27' is a cell that could still be 2 or 7 */
export interface Lesson { cells: Record<string, string>; steps: Step[] }

export const lessons: Record<string, Lesson> = {
  'naked-single': {
    cells: { '40': '=1', '47': '=5', '14': '=8', '74': '=2', '33': '=3', '35': '=6', '53': '=4', '55': '=9' },
    steps: [
      { say: 'What number goes in the yellow cell? Let’s find out.', yellow: ['44'] },
      { say: 'Its row already has 1 and 5. So it can’t be those.', yellow: ['44'], tint: ['r4'], blue: ['40', '47'] },
      { say: 'Its column already has 8 and 2. So it can’t be those either.', yellow: ['44'], tint: ['c4'], blue: ['14', '74'] },
      { say: 'Its box already has 3, 6, 4 and 9.', yellow: ['44'], tint: ['b4'], blue: ['33', '35', '53', '55'] },
      { say: 'The only number left is 7. So it’s 7!', green: ['44'], put: ['44:7'] },
    ],
  },
  'hidden-single': {
    cells: { '01': '=8', '17': '=5', '24': '=5', '60': '=5' },
    steps: [
      { say: 'This box needs a 5. Where can it go?', tint: ['b0'] },
      { say: 'There’s already a 5 in this row. So there can’t be another one here.', blue: ['17'], tint: ['r1'] },
      { say: 'Same with this row.', blue: ['24'], tint: ['r2'] },
      { say: 'And this column.', blue: ['60'], tint: ['c0'] },
      { say: 'This cell already has an 8 in it. So only one spot is left.', blue: ['01'], yellow: ['02'], tint: ['b0'] },
      { say: 'The 5 has to go there!', green: ['02'], put: ['02:5'] },
    ],
  },
  'pointing-pair': {
    cells: { '03': '49', '04': '=1', '05': '24', '13': '=3', '14': '=8', '15': '=5', '23': '=7', '24': '=6', '25': '29', '01': '46', '07': '47' },
    steps: [
      { say: 'Look at the 4s in this box. A 4 can only go in the two yellow cells.', yellow: ['03', '05'], tint: ['b1'] },
      { say: 'We don’t know which one. But they’re both in the top row.', yellow: ['03', '05'], tint: ['r0'] },
      { say: 'So the top row gets its 4 from this box. And a row only gets one 4.', yellow: ['03', '05'], tint: ['r0'] },
      { say: 'So nowhere else in the row can be 4. Cross them out!', yellow: ['03', '05'], blue: ['01', '07'], tint: ['r0'], out: ['01:4', '07:4'] },
    ],
  },
  'naked-pair': {
    cells: { '40': '=1', '41': '27', '42': '=8', '43': '257', '44': '=4', '45': '=6', '46': '27', '47': '=3', '48': '279' },
    steps: [
      { say: 'Both yellow cells can only be 2 or 7. Nothing else.', yellow: ['41', '46'] },
      { say: 'Maybe the first one is 2. Then the other one has to be 7.', yellow: ['41', '46'], put: ['41:2', '46:7'] },
      { say: 'Or it’s the other way round.', yellow: ['41', '46'], put: ['41:7', '46:2'] },
      { say: 'Either way, those two cells use up the 2 and the 7 for this row.', yellow: ['41', '46'], tint: ['r4'] },
      { say: 'So no other cell in the row can be 2 or 7. Cross them out!', yellow: ['41', '46'], blue: ['43', '48'], tint: ['r4'], out: ['43:2', '43:7', '48:2', '48:7'] },
    ],
  },
  'x-wing': {
    cells: { '12': '6', '17': '6', '62': '6', '67': '6', '32': '6', '82': '6', '47': '6' },
    steps: [
      { say: 'We’re only looking at 6s. These are all the places a 6 can still go in two columns.' },
      { say: 'In this row, 6 can only go in the two yellow cells.', yellow: ['12', '17'], tint: ['r1'] },
      { say: 'In this row too. And they line up, like the corners of a rectangle.', yellow: ['12', '17', '62', '67'], tint: ['r6'] },
      { say: 'If this corner is 6, the one below it can’t be. So the 6s go in opposite corners.', yellow: ['17', '62'], green: ['12', '67'], put: ['12:6', '67:6'] },
      { say: 'Or they go in the other two corners.', yellow: ['12', '67'], green: ['17', '62'], put: ['17:6', '62:6'] },
      { say: 'Either way, both columns get their 6 from a corner. So every other 6 in those columns is wrong. Cross them out!', yellow: ['12', '17', '62', '67'], blue: ['32', '82', '47'], tint: ['c2', 'c7'], out: ['32:6', '82:6', '47:6'] },
    ],
  },
  'y-wing': {
    cells: { '11': '12', '17': '13', '61': '23', '67': '38' },
    steps: [
      { say: 'Start with the yellow cell. It’s either 1 or 2.', yellow: ['11'] },
      { say: 'Say it’s 1. Then this cell in the same row can’t be 1. So it’s 3.', yellow: ['11'], green: ['17'], tint: ['r1'], put: ['11:1', '17:3'] },
      { say: 'Say it’s 2. Then this cell in the same column can’t be 2. So it’s 3.', yellow: ['11'], green: ['61'], tint: ['c1'], put: ['11:2', '61:3'] },
      { say: 'So whatever happens, one of the green cells is 3.', green: ['17', '61'] },
      { say: 'The blue cell is in line with both green cells. One of them is 3, so blue can’t be 3. Cross it out!', green: ['17', '61'], blue: ['67'], tint: ['r6', 'c7'], out: ['67:3'] },
    ],
  },
  'xy-chain': {
    cells: { '00': '15', '04': '12', '74': '23', '78': '35', '70': '58', '08': '45' },
    steps: [
      { say: 'This one works like falling dominoes. Start with the yellow cell. It’s 5 or 1.', yellow: ['00'] },
      { say: 'If it’s 5, fine, stop there. But what if it’s 1?', yellow: ['00'], put: ['00:1'] },
      { say: 'Then this cell can’t be 1. So it’s 2.', yellow: ['04'], put: ['00:1', '04:2'], tint: ['r0'] },
      { say: 'So this one can’t be 2. It’s 3.', yellow: ['74'], put: ['00:1', '04:2', '74:3'], tint: ['c4'] },
      { say: 'And this one can’t be 3. It’s 5!', green: ['78'], put: ['00:1', '04:2', '74:3', '78:5'], tint: ['r7'] },
      { say: 'So either the first cell is 5, or the last one is. One of the green cells is always 5.', green: ['00', '78'] },
      { say: 'The blue cells are in line with both of them. So they can’t be 5. Cross them out!', green: ['00', '78'], blue: ['08', '70'], out: ['08:5', '70:5'] },
    ],
  },
  'box-and-line': {
    cells: { '43': '8', '45': '8', '34': '8', '53': '8' },
    steps: [
      { say: 'Look at the 8s in this row. An 8 can only go in the two yellow cells.', yellow: ['43', '45'], tint: ['r4'] },
      { say: 'We don’t know which one. But they’re both in the same box.', yellow: ['43', '45'], tint: ['b4'] },
      { say: 'So this box gets its 8 from that row. And a box only gets one 8.', yellow: ['43', '45'], tint: ['b4'] },
      { say: 'So nowhere else in the box can be 8. Cross them out!', yellow: ['43', '45'], blue: ['34', '53'], tint: ['b4'], out: ['34:8', '53:8'] },
    ],
  },
  'hidden-pair': {
    cells: { '40': '=3', '41': '127', '42': '=4', '43': '15', '44': '=6', '45': '=8', '46': '279', '47': '19', '48': '159' },
    steps: [
      { say: 'This row still needs a 2 and a 7. Where can they go?', tint: ['r4'] },
      { say: 'The 2 only fits in the yellow cells. So does the 7.', yellow: ['41', '46'], tint: ['r4'] },
      { say: 'Two numbers, two cells. One gets the 2 and the other gets the 7.', yellow: ['41', '46'], put: ['41:2', '46:7'] },
      { say: 'Or the other way round. Either way, both cells are taken.', yellow: ['41', '46'], put: ['41:7', '46:2'] },
      { say: 'So nothing else can go in them. Cross out the 1 and the 9!', yellow: ['41', '46'], out: ['41:1', '46:9'] },
    ],
  },
  'naked-triple': {
    cells: { '40': '12', '41': '148', '42': '=5', '43': '23', '44': '=6', '45': '348', '46': '=7', '47': '13', '48': '=9' },
    steps: [
      { say: 'Look at the three yellow cells. They only have 1, 2 and 3 in them.', yellow: ['40', '43', '47'], tint: ['r4'] },
      { say: 'Three cells, three numbers. It could go like this.', yellow: ['40', '43', '47'], put: ['40:1', '43:2', '47:3'] },
      { say: 'Or like this. Either way, they use up the 1, the 2 and the 3.', yellow: ['40', '43', '47'], put: ['40:2', '43:3', '47:1'] },
      { say: 'So no other cell in the row can have them. Cross them out!', yellow: ['40', '43', '47'], blue: ['41', '45'], tint: ['r4'], out: ['41:1', '45:3'] },
    ],
  },
  'hidden-triple': {
    cells: { '40': '13', '41': '125', '42': '=4', '43': '36', '44': '358', '45': '=7', '46': '16', '47': '268', '48': '=9' },
    steps: [
      { say: 'This row still needs a 2, a 5 and an 8. Where can they go?', tint: ['r4'] },
      { say: 'Look for them. They only show up in the three yellow cells.', yellow: ['41', '44', '47'], tint: ['r4'] },
      { say: 'Three numbers, three cells. So each cell gets one of them, maybe like this.', yellow: ['41', '44', '47'], put: ['41:2', '44:5', '47:8'] },
      { say: 'That means nothing else fits in those cells. Cross out everything that isn’t 2, 5 or 8!', yellow: ['41', '44', '47'], out: ['41:1', '44:3', '47:6'] },
    ],
  },
  'naked-quad': {
    cells: { '40': '12', '41': '=5', '42': '23', '43': '168', '44': '=7', '45': '34', '46': '=9', '47': '14', '48': '368' },
    steps: [
      { say: 'Look at the four yellow cells. They only have 1, 2, 3 and 4 in them.', yellow: ['40', '42', '45', '47'], tint: ['r4'] },
      { say: 'Four cells, four numbers. It could go like this.', yellow: ['40', '42', '45', '47'], put: ['40:1', '42:2', '45:3', '47:4'] },
      { say: 'Or like this. Either way, those four numbers are all used up.', yellow: ['40', '42', '45', '47'], put: ['40:2', '42:3', '45:4', '47:1'] },
      { say: 'So no other cell in the row can have them. Cross them out!', yellow: ['40', '42', '45', '47'], blue: ['43', '48'], tint: ['r4'], out: ['43:1', '48:3'] },
    ],
  },
  'hidden-quad': {
    cells: { '33': '126', '34': '238', '35': '=7', '43': '348', '44': '=5', '45': '68', '53': '=9', '54': '68', '55': '146' },
    steps: [
      { say: 'This box still needs 1, 2, 3 and 4. Where can they go?', tint: ['b4'] },
      { say: 'Look for them. They only show up in the four yellow cells.', yellow: ['33', '34', '43', '55'], tint: ['b4'] },
      { say: 'Four numbers, four cells. So each cell gets one of them, maybe like this.', yellow: ['33', '34', '43', '55'], put: ['33:1', '34:2', '43:3', '55:4'] },
      { say: 'That means nothing else fits in those cells. Cross out the 6s and 8s in them!', yellow: ['33', '34', '43', '55'], out: ['33:6', '34:8', '43:8', '55:6'] },
    ],
  },
  swordfish: {
    cells: { '11': '4', '14': '4', '44': '4', '47': '4', '71': '4', '77': '4', '31': '4', '84': '4', '27': '4' },
    steps: [
      { say: 'This is like an X-Wing, but with three rows. We’re only looking at 4s.' },
      { say: 'In these three rows, 4 can only go in the yellow cells.', yellow: ['11', '14', '44', '47', '71', '77'], tint: ['r1', 'r4', 'r7'] },
      { say: 'And all the yellow cells are in the same three columns.', yellow: ['11', '14', '44', '47', '71', '77'], tint: ['c1', 'c4', 'c7'] },
      { say: 'If this one is 4, it blocks the 4 below it. So that row uses its other spot, and so does the next. Every column gets one.', yellow: ['14', '47', '71'], green: ['11', '44', '77'], put: ['11:4', '44:4', '77:4'] },
      { say: 'Or they go in the other three. Every column still gets one.', yellow: ['11', '44', '77'], green: ['14', '47', '71'], put: ['14:4', '47:4', '71:4'] },
      { say: 'So those three columns are done with 4. Cross out every other 4 in them!', yellow: ['11', '14', '44', '47', '71', '77'], blue: ['31', '84', '27'], tint: ['c1', 'c4', 'c7'], out: ['31:4', '84:4', '27:4'] },
    ],
  },
  'xyz-wing': {
    cells: { '11': '123', '17': '23', '20': '13', '12': '35' },
    steps: [
      { say: 'Start with the yellow cell. It’s 1, 2 or 3. Let’s try all three.', yellow: ['11'] },
      { say: 'Say it’s 1. Then this cell in the same box can’t be 1. So it’s 3.', yellow: ['11'], green: ['20'], tint: ['b0'], put: ['11:1', '20:3'] },
      { say: 'Say it’s 2. Then this cell in the same row can’t be 2. So it’s 3.', yellow: ['11'], green: ['17'], tint: ['r1'], put: ['11:2', '17:3'] },
      { say: 'Or it’s 3 itself.', green: ['11'], put: ['11:3'] },
      { say: 'So whatever happens, one of the green cells is 3.', green: ['11', '17', '20'] },
      { say: 'The blue cell shares a row or a box with all three. So it can’t be 3. Cross it out!', green: ['11', '17', '20'], blue: ['12'], tint: ['r1', 'b0'], out: ['12:3'] },
    ],
  },
  'w-wing': {
    cells: { '11': '12', '77': '12', '41': '1', '47': '1', '17': '28', '71': '26' },
    steps: [
      { say: 'The two yellow cells are twins. Each one is 1 or 2.', yellow: ['11', '77'] },
      { say: 'Now look at this row. Its 1 can only go in the two blue cells.', yellow: ['11', '77'], blue: ['41', '47'], tint: ['r4'] },
      { say: 'What if both twins were 1? Then neither blue cell could be 1.', yellow: ['11', '77'], blue: ['41', '47'], tint: ['c1', 'c7'], put: ['11:1', '77:1'], out: ['41:1', '47:1'] },
      { say: 'But then this row has no 1 at all. That’s not allowed!', blue: ['41', '47'], tint: ['r4'], put: ['11:1', '77:1'], out: ['41:1', '47:1'] },
      { say: 'So they can’t both be 1. At least one twin is 2.', green: ['11', '77'] },
      { say: 'These cells are in line with both twins. So they can’t be 2. Cross them out!', green: ['11', '77'], blue: ['17', '71'], out: ['17:2', '71:2'] },
    ],
  },
  'simple-colouring': {
    cells: { '11': '7', '17': '7', '57': '7', '52': '7', '22': '7', '31': '7' },
    steps: [
      { say: 'We’re only looking at 7s. In this row, the 7 goes in one of these two. We’ll colour one green and one yellow.', green: ['11'], yellow: ['17'], tint: ['r1'] },
      { say: 'This column has two spots too. If yellow is wrong, the other one is right. So it’s green.', green: ['11', '57'], yellow: ['17'], tint: ['c7'] },
      { say: 'And this row has two. If green is wrong, the other one is right. So it’s yellow.', green: ['11', '57'], yellow: ['17', '52'], tint: ['r5'] },
      { say: 'So either all the greens are 7…', green: ['11', '57'], yellow: ['17', '52'], put: ['11:7', '57:7'] },
      { say: '…or all the yellows are.', green: ['11', '57'], yellow: ['17', '52'], put: ['17:7', '52:7'] },
      { say: 'Each blue cell shares a line or box with a green and a yellow. One of those is 7, so blue isn’t. Cross them out!', green: ['11', '57'], yellow: ['17', '52'], blue: ['22', '31'], out: ['22:7', '31:7'] },
      { say: 'One more trick: if two greens ever share a line or box, green is wrong everywhere. So every yellow is right!', green: ['11', '57'], yellow: ['17', '52'] },
    ],
  },
  'rectangle-elimination': {
    cells: { '11': '9', '71': '9', '77': '9', '16': '9', '27': '9' },
    steps: [
      { say: 'We’re only looking at 9s. Could the yellow cell be 9? Let’s try it and see.', yellow: ['11'] },
      { say: 'If it’s 9, nothing else in its column can be. So this one is out.', yellow: ['11'], blue: ['71'], tint: ['c1'], put: ['11:9'], out: ['71:9'] },
      { say: 'This row only had two spots for a 9. One is gone, so it has to be this one.', yellow: ['11'], green: ['77'], tint: ['r7'], put: ['11:9', '77:9'], out: ['71:9'] },
      { say: 'Now look at this box. One 9 is in line with yellow, the other is in line with green. Both are out!', yellow: ['11'], green: ['77'], blue: ['16', '27'], tint: ['b2'], put: ['11:9', '77:9'], out: ['71:9', '16:9', '27:9'] },
      { say: 'So this box has nowhere to put its 9. That’s not allowed!', blue: ['16', '27'], tint: ['b2'], out: ['16:9', '27:9'] },
      { say: 'So the yellow cell was never a 9. Cross it out!', yellow: ['11'], out: ['11:9'] },
    ],
  },
  'chute-remote-pair': {
    cells: { '01': '12', '14': '12', '26': '=5', '27': '=8', '28': '29', '10': '25', '03': '26' },
    steps: [
      { say: 'The two yellow cells are twins. Each one is 1 or 2.', yellow: ['01', '14'] },
      { say: 'What if both twins were 1? Then these two rows have used up their 1.', yellow: ['01', '14'], tint: ['r0', 'r1'], put: ['01:1', '14:1'] },
      { say: 'The last box needs a 1 too. It would have to be in one of these three cells.', yellow: ['01', '14'], blue: ['26', '27', '28'], put: ['01:1', '14:1'] },
      { say: 'But look: a 5, an 8, and a cell that’s 2 or 9. No room for a 1!', blue: ['26', '27', '28'], tint: ['b2'] },
      { say: 'So the twins can’t both be 1. At least one of them is 2.', green: ['01', '14'] },
      { say: 'Each blue cell shares a row or box with both twins. So they can’t be 2. Cross them out!', green: ['01', '14'], blue: ['10', '03'], out: ['10:2', '03:2'] },
    ],
  },
  jellyfish: {
    cells: { '11': '3', '13': '3', '33': '3', '35': '3', '65': '3', '67': '3', '87': '3', '81': '3', '41': '3', '73': '3', '25': '3', '57': '3' },
    steps: [
      { say: 'This is a Swordfish with one more row. We’re only looking at 3s.' },
      { say: 'In these four rows, 3 can only go in the yellow cells.', yellow: ['11', '13', '33', '35', '65', '67', '87', '81'], tint: ['r1', 'r3', 'r6', 'r8'] },
      { say: 'And all the yellow cells are in the same four columns.', yellow: ['11', '13', '33', '35', '65', '67', '87', '81'], tint: ['c1', 'c3', 'c5', 'c7'] },
      { say: 'It could go like this. Every column gets one.', yellow: ['13', '35', '67', '81'], green: ['11', '33', '65', '87'], put: ['11:3', '33:3', '65:3', '87:3'] },
      { say: 'Or like this. Every column still gets one.', yellow: ['11', '33', '65', '87'], green: ['13', '35', '67', '81'], put: ['13:3', '35:3', '67:3', '81:3'] },
      { say: 'So those four columns are done with 3. Cross out every other 3 in them!', yellow: ['11', '13', '33', '35', '65', '67', '87', '81'], blue: ['41', '73', '25', '57'], tint: ['c1', 'c3', 'c5', 'c7'], out: ['41:3', '73:3', '25:3', '57:3'] },
    ],
  },
  'wxyz-wing': {
    cells: { '41': '123', '46': '14', '48': '24', '30': '34', '40': '49', '42': '48' },
    steps: [
      { say: 'Start with the yellow cell. It’s 1, 2 or 3. Let’s try all three.', yellow: ['41'] },
      { say: 'Say it’s 1. Then this cell in the same row can’t be 1. So it’s 4.', yellow: ['41'], green: ['46'], tint: ['r4'], put: ['41:1', '46:4'] },
      { say: 'Say it’s 2. Then this one can’t be 2. So it’s 4.', yellow: ['41'], green: ['48'], tint: ['r4'], put: ['41:2', '48:4'] },
      { say: 'Say it’s 3. Then this one in the same box can’t be 3. So it’s 4!', yellow: ['41'], green: ['30'], tint: ['b3'], put: ['41:3', '30:4'] },
      { say: 'So whatever happens, one of the green cells is 4.', green: ['46', '48', '30'] },
      { say: 'The blue cells share a row or a box with all three greens. So they can’t be 4. Cross them out!', green: ['46', '48', '30'], blue: ['40', '42'], tint: ['r4', 'b3'], out: ['40:4', '42:4'] },
    ],
  },
  'x-cycles': {
    cells: { '12': '5', '16': '5', '28': '5', '68': '5', '76': '5', '72': '5', '07': '5', '87': '5', '42': '5' },
    steps: [
      { say: 'We’re only looking at 5s. Let’s walk in a circle and see what happens.' },
      { say: 'Say this one is 5. Then nothing else in its column can be, so this one isn’t.', green: ['12'], yellow: ['72'], tint: ['c2'], put: ['12:5'] },
      { say: 'This row only had two spots for a 5. So it has to be the other one.', green: ['12', '76'], yellow: ['72'], tint: ['r7'], put: ['12:5', '76:5'] },
      { say: 'Then this one in the same box isn’t. So this column’s 5 goes in its other spot.', green: ['12', '76', '28'], yellow: ['72', '68'], tint: ['b8', 'c8'], put: ['12:5', '76:5', '28:5'] },
      { say: 'Then this one isn’t, and we’re back where we started. Yes, no, yes, no, all the way round!', green: ['12', '76', '28'], yellow: ['72', '68', '16'], tint: ['b2', 'r1'], put: ['12:5', '76:5', '28:5'] },
      { say: 'And if the first one isn’t 5? Then they all swap.', green: ['12', '28', '76'], yellow: ['16', '68', '72'], put: ['16:5', '68:5', '72:5'] },
      { say: 'This box has a green and a yellow in it. One of them is 5, both ways. Same for the other box and column.', green: ['12', '28', '76'], yellow: ['16', '68', '72'], tint: ['b2', 'b8', 'c2'] },
      { say: 'So nothing else in those can be 5. Cross them out!', green: ['12', '28', '76'], yellow: ['16', '68', '72'], blue: ['07', '87', '42'], tint: ['b2', 'b8', 'c2'], out: ['07:5', '87:5', '42:5'] },
    ],
  },
  '3d-medusa': {
    cells: { '11': '12', '17': '13', '61': '25', '64': '35', '14': '38', '67': '38' },
    steps: [
      { say: 'This cell is 1 or 2. So there are two worlds: a green one and a yellow one.', blue: ['11'] },
      { say: 'Green world: it’s 1. So this one can’t be 1, and it’s 3.', green: ['11', '17'], tint: ['r1'], put: ['11:1', '17:3'] },
      { say: 'This column has just two spots for a 2, and the first cell didn’t take it. So it goes here.', green: ['11', '17', '61'], tint: ['c1'], put: ['11:1', '17:3', '61:2'] },
      { say: 'And this row has just two spots for a 5. So it goes here.', green: ['11', '17', '61', '64'], tint: ['r6'], put: ['11:1', '17:3', '61:2', '64:5'] },
      { say: 'Yellow world: the first cell is 2. Follow it the same way and every cell changes.', yellow: ['11', '17', '61', '64'], put: ['11:2', '17:1', '61:5', '64:3'] },
      { say: 'It works backwards too. Find out just one of them, and you know which world you’re in.', blue: ['11', '17', '61', '64'] },
      { say: 'Now look for the 3s. The green world has one here, and the yellow world has one there.', green: ['17'], yellow: ['64'], put: ['17:3', '64:3'] },
      { say: 'Each blue cell is in line with both. So it can’t be 3 in either world. Cross them out!', green: ['17'], yellow: ['64'], blue: ['14', '67'], out: ['14:3', '67:3'] },
      { say: 'And if one world ever breaks, the other one is right. All of it, in one go!', green: ['11', '17', '61', '64'], put: ['11:1', '17:3', '61:2', '64:5'] },
    ],
  },
  'als-xz': {
    cells: { '10': '12', '11': '23', '60': '14', '72': '34', '12': '36', '71': '38' },
    steps: [
      { say: 'This is a Y-Wing with teams instead of single cells. Here’s a yellow team and a green team.', yellow: ['10', '11'], green: ['60', '72'] },
      { say: 'Both teams can have a 1. But those cells are in the same column, so only one team gets it.', yellow: ['10'], green: ['60'], tint: ['c0'] },
      { say: 'Say yellow doesn’t get the 1. Then this cell is 2, and the one next to it is 3.', yellow: ['10', '11'], put: ['10:2', '11:3'] },
      { say: 'Say yellow does get the 1. Then green doesn’t. So this cell is 4, and its teammate is 3.', yellow: ['10'], green: ['60', '72'], tint: ['c0'], put: ['10:1', '60:4', '72:3'] },
      { say: 'So whatever happens, one of these two is 3.', green: ['11', '72'] },
      { say: 'Each blue cell shares a line or box with both of them. So they can’t be 3. Cross them out!', green: ['11', '72'], blue: ['12', '71'], out: ['12:3', '71:3'] },
    ],
  },
  fireworks: {
    cells: { '11': '1235', '17': '128', '71': '136' },
    steps: [
      { say: 'Look at the yellow corner. One green cell is along its row, and one is down its column.', yellow: ['11'], green: ['17', '71'], tint: ['r1', 'c1'] },
      { say: 'Think about the 1. Outside the corner’s box, this row can only have a 1 in the green cell. Same for the column.', yellow: ['11'], green: ['17', '71'], tint: ['r1', 'c1'] },
      { say: 'What if neither green cell is 1? Then the row and the column both need a 1 inside this box.', yellow: ['11'], tint: ['b0'] },
      { say: 'But a box only gets one 1! It has to be on both lines at once. That’s the corner.', yellow: ['11'], tint: ['r1', 'c1'], put: ['11:1'] },
      { say: 'So the 1 is always in one of these three cells. The 2 and the 3 work the same way.', green: ['11', '17', '71'] },
      { say: 'Three numbers, three cells. They’re full! Cross out everything that isn’t 1, 2 or 3.', green: ['11', '17', '71'], out: ['11:5', '17:8', '71:6'] },
    ],
  },
  'twinned-xy-chains': {
    cells: { '11': '14', '14': '24', '17': '34', '61': '15', '64': '256', '67': '36', '12': '48', '41': '17', '87': '39', '60': '57' },
    steps: [
      { say: 'Look at the six yellow cells. Which numbers are in them? Just 1, 2, 3, 4, 5 and 6.', yellow: ['11', '14', '17', '61', '64', '67'] },
      { say: 'Can we use the 4 twice? No, all the 4s are in the same row.', yellow: ['11', '14', '17'], tint: ['r1'] },
      { say: 'Can we use the 1 twice? No, both 1s are in the same column.', yellow: ['11', '61'], tint: ['c1'] },
      { say: 'It’s like that for all six. So each number gets used once at most.', yellow: ['11', '14', '17', '61', '64', '67'] },
      { say: 'Six cells to fill, six numbers, no repeats. So every number has to be used!', green: ['11', '14', '17', '61', '64', '67'] },
      { say: 'So this row’s 4 is in a green cell. This column’s 1 is too. Cross out the extras!', green: ['11', '14', '17', '61', '64', '67'], blue: ['12', '41', '87', '60'], out: ['12:4', '41:1', '87:3', '60:5'] },
    ],
  },
  'inference-chains': {
    cells: { '11': '15', '16': '258', '66': '568', '62': '57', '22': '59', '71': '58' },
    steps: [
      { say: 'More falling dominoes, but now we can jump between numbers. Is the yellow cell 5?', yellow: ['11'] },
      { say: 'If it is, fine, stop there. If it’s not, this row has only one other spot for a 5. So it goes here.', yellow: ['11'], blue: ['16'], tint: ['r1'], put: ['16:5'] },
      { say: 'Now that cell isn’t 8. This column has only one other spot for an 8. So it goes here.', blue: ['66'], tint: ['c6'], put: ['16:5', '66:8'] },
      { say: 'Now that cell isn’t 5. This row has only one other spot for a 5. So it goes here!', green: ['62'], tint: ['r6'], put: ['16:5', '66:8', '62:5'] },
      { say: 'So either the first cell is 5, or the last one is. One of the green cells is always 5.', green: ['11', '62'] },
      { say: 'Each blue cell shares a column or box with both. So they can’t be 5. Cross them out!', green: ['11', '62'], blue: ['22', '71'], out: ['22:5', '71:5'] },
    ],
  },
  'sk-loop': {
    cells: {
      '11': '=7', '17': '=8', '71': '=9', '77': '=7',
      '10': '1234', '12': '1234', '16': '1234', '18': '1234', '70': '1234', '72': '1234', '76': '1234', '78': '1234',
      '01': '3456', '21': '3456', '07': '3456', '27': '3456', '61': '3456', '81': '3456', '67': '3456', '87': '3456',
      '14': '19', '74': '26', '41': '58', '47': '69', '00': '39', '28': '49',
    },
    steps: [
      { say: 'This one’s a monster, but it’s really just counting. Find four filled cells that make a rectangle.', blue: ['11', '17', '71', '77'] },
      { say: 'Around them there are 16 empty cells. Yellow ones beside them, green ones above and below.', blue: ['11', '17', '71', '77'], yellow: ['10', '12', '16', '18', '70', '72', '76', '78'], green: ['01', '21', '07', '27', '61', '81', '67', '87'] },
      { say: 'The yellows in this row can use 1 and 2, but only once each. Same in the other row. That fills 4 cells at most.', yellow: ['10', '12', '16', '18', '70', '72', '76', '78'], tint: ['r1', 'r7'] },
      { say: 'The greens in this column can use 5 and 6, once each. Same in the other column. 4 more at most.', green: ['01', '21', '07', '27', '61', '81', '67', '87'], tint: ['c1', 'c7'] },
      { say: 'And each box can use 3 and 4 once. Four boxes, so 8 more at most.', yellow: ['10', '12', '16', '18', '70', '72', '76', '78'], green: ['01', '21', '07', '27', '61', '81', '67', '87'], tint: ['b0', 'b2', 'b6', 'b8'] },
      { say: '4 and 4 and 8 is 16. Only just enough for 16 cells! So every single one of those has to be used.', yellow: ['10', '12', '16', '18', '70', '72', '76', '78'], green: ['01', '21', '07', '27', '61', '81', '67', '87'] },
      { say: 'So nobody else gets them. No 1 or 2 in those rows, no 5 or 6 in those columns, no 3 or 4 in those boxes!', yellow: ['10', '12', '16', '18', '70', '72', '76', '78'], green: ['01', '21', '07', '27', '61', '81', '67', '87'], blue: ['14', '74', '41', '47', '00', '28'], out: ['14:1', '74:2', '41:5', '47:6', '00:3', '28:4'] },
    ],
  },
  skyscraper: {
    cells: { '11': '6', '17': '6', '61': '6', '68': '6', '28': '6', '87': '6' },
    steps: [
      { say: 'This is a crooked X-Wing, called a Skyscraper. We’re only looking at 6s.' },
      { say: 'In these two rows, 6 can only go in the yellow cells.', yellow: ['11', '17', '61', '68'], tint: ['r1', 'r6'] },
      { say: 'On this side they line up. They’re in the same column, so they can’t both be 6.', yellow: ['11', '61'], tint: ['c1'] },
      { say: 'So at least one row has to use its other spot. One of the green cells is always 6.', green: ['17', '68'], tint: ['r1', 'r6'] },
      { say: 'Each blue cell shares a column with one green and a box with the other. So it can’t be 6. Cross them out!', green: ['17', '68'], blue: ['28', '87'], out: ['28:6', '87:6'] },
    ],
  },
  kite: {
    cells: { '12': '8', '17': '8', '21': '8', '71': '8', '77': '8' },
    steps: [
      { say: 'This is a crooked X-Wing, called a Kite. We’re only looking at 8s.' },
      { say: 'In this row, 8 can only go in two cells.', yellow: ['12', '17'], tint: ['r1'] },
      { say: 'In this column, 8 can only go in two cells as well.', yellow: ['21', '71'], tint: ['c1'] },
      { say: 'These two are in the same box, so they can’t both be 8.', yellow: ['12', '21'], tint: ['b0'] },
      { say: 'So the row or the column has to use its other spot. One of the green cells is always 8.', green: ['17', '71'], tint: ['r1', 'c1'] },
      { say: 'The blue cell is in line with both greens. So it can’t be 8. Cross it out!', green: ['17', '71'], blue: ['77'], tint: ['r7', 'c7'], out: ['77:8'] },
    ],
  },
  'finned-jellyfish': {
    cells: { '11': '3', '13': '3', '33': '3', '35': '3', '65': '3', '67': '3', '87': '3', '81': '3', '88': '3', '77': '3' },
    steps: [
      { say: 'We’re only looking at 3s. The yellow cells are nearly a Jellyfish: four rows, four columns.', yellow: ['11', '13', '33', '35', '65', '67', '87', '81'], tint: ['r1', 'r3', 'r6', 'r8'] },
      { say: 'But there’s an extra 3 in this row. The green one spoils it!', yellow: ['11', '13', '33', '35', '65', '67', '87', '81'], green: ['88'], tint: ['r8'] },
      { say: 'If the green one is wrong, it’s a normal Jellyfish. Its rows use up all four columns, so blue can’t be 3.', yellow: ['11', '13', '33', '35', '65', '67', '87', '81'], blue: ['77'], tint: ['c7'], out: ['88:3', '77:3'] },
      { say: 'If the green one is right, it’s in the same box as blue. Blue still can’t be 3!', green: ['88'], blue: ['77'], tint: ['b8'], put: ['88:3'], out: ['77:3'] },
      { say: 'Both ways, blue loses. So cross it out!', yellow: ['11', '13', '33', '35', '65', '67', '87', '81'], green: ['88'], blue: ['77'], out: ['77:3'] },
    ],
  },
  'finned-x-wing': {
    cells: { '11': '2', '17': '2', '61': '2', '67': '2', '68': '2', '77': '2', '87': '2' },
    steps: [
      { say: 'We’re only looking at 2s. The yellow cells are nearly an X-Wing.', yellow: ['11', '17', '61', '67'], tint: ['r1', 'r6'] },
      { say: 'But there’s an extra 2 in this row. The green one spoils it!', yellow: ['11', '17', '61', '67'], green: ['68'], tint: ['r6'] },
      { say: 'If the green one is wrong, it’s a normal X-Wing. Then the blue cells can’t be 2.', yellow: ['11', '17', '61', '67'], blue: ['77', '87'], tint: ['c7'], out: ['68:2', '77:2', '87:2'] },
      { say: 'If the green one is right, it’s in the same box as the blue cells. They still can’t be 2!', green: ['68'], blue: ['77', '87'], tint: ['b8'], put: ['68:2'], out: ['77:2', '87:2'] },
      { say: 'Both ways, blue loses. So cross them out!', yellow: ['11', '17', '61', '67'], green: ['68'], blue: ['77', '87'], out: ['77:2', '87:2'] },
    ],
  },
  'finned-swordfish': {
    cells: { '11': '4', '14': '4', '44': '4', '47': '4', '71': '4', '77': '4', '78': '4', '67': '4', '87': '4' },
    steps: [
      { say: 'We’re only looking at 4s. The yellow cells are nearly a Swordfish: three rows, three columns.', yellow: ['11', '14', '44', '47', '71', '77'], tint: ['r1', 'r4', 'r7'] },
      { say: 'But there’s an extra 4 in this row. The green one spoils it!', yellow: ['11', '14', '44', '47', '71', '77'], green: ['78'], tint: ['r7'] },
      { say: 'If the green one is wrong, it’s a normal Swordfish. Then the blue cells can’t be 4.', yellow: ['11', '14', '44', '47', '71', '77'], blue: ['67', '87'], tint: ['c7'], out: ['78:4', '67:4', '87:4'] },
      { say: 'If the green one is right, it’s in the same box as the blue cells. They still can’t be 4!', green: ['78'], blue: ['67', '87'], tint: ['b8'], put: ['78:4'], out: ['67:4', '87:4'] },
      { say: 'Both ways, blue loses. So cross them out!', yellow: ['11', '14', '44', '47', '71', '77'], green: ['78'], blue: ['67', '87'], out: ['67:4', '87:4'] },
    ],
  },
  'franken-swordfish': {
    cells: { '11': '6', '16': '6', '41': '6', '47': '6', '66': '6', '77': '6', '71': '6', '36': '6', '27': '6' },
    steps: [
      { say: 'This is a Swordfish where a box joins in. We’re only looking at 6s.' },
      { say: 'In these two rows and this box, 6 can only go in the yellow cells.', yellow: ['11', '16', '41', '47', '66', '77'], tint: ['r1', 'r4', 'b8'] },
      { say: 'And all the yellow cells are in the same three columns.', yellow: ['11', '16', '41', '47', '66', '77'], tint: ['c1', 'c6', 'c7'] },
      { say: 'It could go like this. Every column gets one.', yellow: ['16', '41', '77'], green: ['11', '47', '66'], put: ['11:6', '47:6', '66:6'] },
      { say: 'Or like this. Every column still gets one.', yellow: ['11', '47', '66'], green: ['16', '41', '77'], put: ['16:6', '41:6', '77:6'] },
      { say: 'So those three columns are done with 6. Cross out every other 6 in them!', yellow: ['11', '16', '41', '47', '66', '77'], blue: ['71', '36', '27'], tint: ['c1', 'c6', 'c7'], out: ['71:6', '36:6', '27:6'] },
    ],
  },
  'pattern-overlay': {
    cells: { '00': '=1', '13': '=1', '26': '=1', '31': '=1', '44': '=1', '57': '1', '58': '1', '62': '1', '65': '1', '72': '1', '75': '1', '82': '1', '87': '1', '88': '1' },
    steps: [
      { say: 'We’re only looking at 1s. Four rows still need one. Let’s find every way to finish.', tint: ['r5', 'r6', 'r7', 'r8'] },
      { say: 'Here’s one way. No two 1s share a row, column or box.', green: ['57', '62', '75', '88'], put: ['57:1', '62:1', '75:1', '88:1'] },
      { say: 'Here’s another.', green: ['58', '65', '72', '87'], put: ['58:1', '65:1', '72:1', '87:1'] },
      { say: 'There are four ways in total. These are all the cells they ever use.', green: ['57', '58', '62', '65', '72', '75', '87', '88'] },
      { say: 'The blue cell never gets used. If it was 1, these two rows would have to share one column. They can’t!', blue: ['82'], yellow: ['65', '75'], tint: ['c5'], put: ['82:1'] },
      { say: 'One of the four ways is the real one, and none of them use blue. Cross it out!', green: ['57', '58', '62', '65', '72', '75', '87', '88'], blue: ['82'], out: ['82:1'] },
    ],
  },
  'death-blossom': {
    cells: { '14': '12', '11': '14', '10': '34', '64': '25', '75': '35', '15': '36', '70': '38' },
    steps: [
      { say: 'Think of a flower. The yellow cell is the stem. It’s 1 or 2.', yellow: ['14'] },
      { say: 'Say it’s 1. Then this one in the same row can’t be 1. It’s 4. So the one next to it is 3.', yellow: ['14'], green: ['11', '10'], tint: ['r1'], put: ['14:1', '11:4', '10:3'] },
      { say: 'Say it’s 2. Then this one in the same column can’t be 2. It’s 5. So this one in its box is 3.', yellow: ['14'], green: ['64', '75'], tint: ['c4'], put: ['14:2', '64:5', '75:3'] },
      { say: 'So whatever the stem is, one of these two is 3.', green: ['10', '75'] },
      { say: 'The blue cells are in line with both of them. So they can’t be 3. Cross them out!', green: ['10', '75'], blue: ['15', '70'], out: ['15:3', '70:3'] },
    ],
  },
  'aligned-pair-exclusion': {
    cells: { '11': '13', '12': '24', '20': '12', '01': '23' },
    steps: [
      { say: 'Could the second yellow cell be 2? Let’s try it with everything the first one could be.', yellow: ['11', '12'] },
      { say: 'Try 1 and 2. This blue cell is in the same box, and it needs a 1 or a 2. Now it has nothing!', yellow: ['11', '12'], blue: ['20'], tint: ['b0'], put: ['11:1', '12:2'], out: ['20:1', '20:2'] },
      { say: 'Try 3 and 2. This blue cell needs a 2 or a 3. Now it has nothing!', yellow: ['11', '12'], blue: ['01'], tint: ['b0'], put: ['11:3', '12:2'], out: ['01:2', '01:3'] },
      { say: 'That’s everything the first cell could be. The 2 broke something every time.', yellow: ['11', '12'] },
      { say: 'So the second cell can’t be 2. Cross it out!', yellow: ['11', '12'], out: ['12:2'] },
    ],
  },
  'sue-de-coq': {
    cells: { '40': '238', '41': '258', '47': '28', '52': '35', '45': '29', '31': '36' },
    steps: [
      { say: 'Start with these two cells. They’re in a row and in a box at the same time.', yellow: ['40', '41'], tint: ['r4', 'b3'] },
      { say: 'Add two helpers: a blue one in the same row and a green one in the same box.', yellow: ['40', '41'], blue: ['47'], green: ['52'], tint: ['r4', 'b3'] },
      { say: 'Which numbers are in all four cells? Just 2, 3, 5 and 8. Four cells, four numbers!', yellow: ['40', '41'], blue: ['47'], green: ['52'] },
      { say: 'The 2s and 8s are all in the row. So each one can only be used once.', yellow: ['40', '41'], blue: ['47'], tint: ['r4'] },
      { say: 'The 3s and 5s are all in the box. So each one can only be used once too.', yellow: ['40', '41'], green: ['52'], tint: ['b3'] },
      { say: 'So all four numbers get used up. No more 2 or 8 in the row, and no more 3 or 5 in the box!', yellow: ['40', '41'], green: ['52', '47'], blue: ['45', '31'], tint: ['r4', 'b3'], out: ['45:2', '31:3'] },
    ],
  },
  exocet: {
    cells: {
      '00': '123', '01': '123', '14': '1237', '27': '1236', '24': '=8', '17': '=9',
      '32': '1', '34': '1', '37': '1', '62': '1', '64': '1', '67': '1',
      '42': '2', '44': '2', '47': '2', '72': '2', '74': '2', '77': '2',
      '52': '3', '54': '3', '57': '3', '82': '3', '84': '3', '87': '3',
    },
    steps: [
      { say: 'The final boss! The two yellow cells will be two of 1, 2 and 3. The green cells are their secret copies.', yellow: ['00', '01'], green: ['14', '27'] },
      { say: 'Say the yellows are 1 and 2. Let’s follow the 1.', yellow: ['00', '01'], put: ['00:1', '01:2'] },
      { say: 'Each of these three columns needs a 1. Lower down, 1s only fit in two rows. So only two columns get theirs there.', blue: ['32', '34', '37', '62', '64', '67'], tint: ['c2', 'c4', 'c7'], put: ['00:1', '01:2'] },
      { say: 'The third column needs its 1 up here. Not in the top row or the first box, because yellow used those.', yellow: ['00', '01'], tint: ['r0', 'b0'], put: ['00:1', '01:2'] },
      { say: 'And these cells are full. So the only spots left are the green cells. One of them has to be 1!', blue: ['24', '17'], green: ['14', '27'], put: ['00:1', '01:2'] },
      { say: 'The 2 works the same way. So the greens get the same two numbers as the yellows.', yellow: ['00', '01'], green: ['14', '27'], put: ['00:1', '01:2', '14:1', '27:2'] },
      { say: 'It’s the same for any two numbers. So the greens can only be 1, 2 or 3. Cross out the rest!', yellow: ['00', '01'], green: ['14', '27'], out: ['14:7', '27:6'] },
    ],
  },
  'bowmans-bingo': {
    cells: { '11': '12', '17': '13', '61': '14', '67': '34' },
    steps: [
      { say: 'When nothing else works, just try something. The yellow cell is 1 or 2. Let’s try 1.', yellow: ['11'], put: ['11:1'] },
      { say: 'Then this one can’t be 1. So it’s 3.', yellow: ['17'], tint: ['r1'], put: ['11:1', '17:3'] },
      { say: 'And this one can’t be 1 either. So it’s 4.', yellow: ['61'], tint: ['c1'], put: ['11:1', '17:3', '61:4'] },
      { say: 'Now look at this one. It can’t be 3 and it can’t be 4. There’s nothing left!', blue: ['67'], tint: ['c7', 'r6'], put: ['11:1', '17:3', '61:4'], out: ['67:3', '67:4'] },
      { say: 'It broke. So 1 was wrong. Cross it out!', yellow: ['11'], out: ['11:1'] },
      { say: 'If nothing breaks, you haven’t learned anything. Rub it all out and try another one.' },
    ],
  },
  'forcing-chains': {
    cells: { '44': '123', '47': '19', '74': '29', '55': '38', '75': '89', '77': '59' },
    steps: [
      { say: 'The yellow cell is 1, 2 or 3. Let’s try all three and watch the blue cell.', yellow: ['44'], blue: ['77'] },
      { say: 'Say it’s 1. Then this one is 9. So the blue cell below it can’t be 9.', yellow: ['44'], green: ['47'], blue: ['77'], tint: ['c7'], put: ['44:1', '47:9'], out: ['77:9'] },
      { say: 'Say it’s 2. Then this one is 9. So the blue cell in its row can’t be 9.', yellow: ['44'], green: ['74'], blue: ['77'], tint: ['r7'], put: ['44:2', '74:9'], out: ['77:9'] },
      { say: 'Say it’s 3. Then this one is 8, and the one below it is 9. Blue can’t be 9 again!', yellow: ['44'], green: ['55', '75'], blue: ['77'], tint: ['r7'], put: ['44:3', '55:8', '75:9'], out: ['77:9'] },
      { say: 'Whatever we pick, blue is never 9. So cross it out!', yellow: ['44'], blue: ['77'], out: ['77:9'] },
    ],
  },
}

/** The lesson for a pattern. Some patterns come in different shapes, so pick the one that's on the board. */
export function lessonFor(slug: string, hint = '') {
  const shape = hint.includes('Skyscraper') ? 'skyscraper' : hint.includes('Kite') ? 'kite' : hint.includes('Finned Jellyfish') ? 'finned-jellyfish' : slug
  return { shape, lesson: lessons[shape] }
}
