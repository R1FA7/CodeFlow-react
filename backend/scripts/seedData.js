// Times are in minutes from now. null means the contest still waits for an admin.
const DAY = 24 * 60

const windowSum = {
  title: 'Quiet hour',
  tags: ['sliding window', 'arrays'],
  statement: `A library counts the visitors who arrive in each of **n** hours. The staff want to clean during **k** hours in a row, and they want to disturb as few people as possible.

Find the smallest number of visitors in any **k** consecutive hours.

## Input
The first line has two integers \`n\` and \`k\`. The second line has \`n\` integers, the visitors in each hour.

## Output
Print one integer, the smallest total.

## Limits
- 1 ≤ k ≤ n ≤ 200000
- 0 ≤ visitors in an hour ≤ 1000000000`,
  tests: [['5 2\n4 1 3 9 2', '4'], ['3 3\n1 1 1', '3'], ['1 1\n0', '0'],
    ['6 1\n1000000000 7 1000000000 9 12 8', '7'], ['4 2\n1000000000 1000000000 1000000000 1000000000', '2000000000'],
    ['8 4\n5 5 5 5 1 1 1 1', '4']],
}

const parcels = {
  title: 'Two parcels',
  tags: ['hashing', 'arrays'],
  statement: `A courier can carry exactly two parcels, and their weights must add up to **exactly** \`t\`. Given the weights in a warehouse, decide whether such a pair exists.

## Input
The first line has \`n\` and \`t\`. The second line has \`n\` integers, the weights.

## Output
Print \`YES\` if two different parcels weigh \`t\` together, otherwise print \`NO\`.

## Limits
- 2 ≤ n ≤ 200000
- 1 ≤ weight, t ≤ 1000000000`,
  tests: [['4 9\n2 7 11 15', 'YES'], ['3 6\n3 4 5', 'NO'], ['2 6\n3 3', 'YES'], ['5 100\n1 2 3 4 5', 'NO'],
    ['6 14\n10 1 2 3 4 5', 'YES']],
}

const lift = {
  title: 'Lift log',
  tags: ['simulation'],
  statement: `A lift starts on floor **0**. Its log holds one letter for each move: \`U\` for one floor up and \`D\` for one floor down. Print the highest floor it reached.

## Input
One line with the log, between 1 and 100000 letters.

## Output
Print one integer, the highest floor.`,
  tests: [['UUDUU', '3'], ['DDD', '0'], ['U', '1'], ['DUDUUU', '2'], ['UDUDUD', '1']],
}

const roads = {
  title: 'Flooded roads',
  tags: ['graphs', 'bfs'],
  statement: `After heavy rain, only some roads between **n** towns are still open. You are in town \`1\` and need to reach town \`n\`. Every open road takes one hour in either direction.

## Input
The first line has \`n\` and \`m\`. Each of the next \`m\` lines has two towns joined by an open road.

## Output
Print the fewest hours needed, or \`-1\` if town \`n\` can't be reached.

## Limits
- 2 ≤ n ≤ 100000
- 0 ≤ m ≤ 200000`,
  tests: [['4 4\n1 2\n2 3\n3 4\n1 3', '2'], ['3 1\n1 2', '-1'], ['2 1\n2 1', '1'], ['2 0', '-1'],
    ['6 6\n1 2\n2 3\n3 6\n1 4\n4 5\n5 6', '3']],
}

const stairs = {
  title: 'Paint the stairs',
  tags: ['dp'],
  statement: `A staircase has **n** steps. Each step is painted red or white, and no two red steps may touch. Count the ways to paint it, **modulo 1000000007**.

## Input
One integer \`n\`.

## Output
Print the number of ways modulo 1000000007.

## Limits
- 1 ≤ n ≤ 1000000`,
  tests: [['2', '3'], ['3', '5'], ['1', '2'], ['10', '144'], ['50', '951279875']],
}

const brackets = {
  title: 'Broken brackets',
  tags: ['stack', 'strings'],
  statement: `You are given a line made of the characters \`()[]{}\`. Print \`OK\` if every bracket is closed by the right partner in the right order. Otherwise print the position of the first bracket that breaks the rule, counting from 1. If the line ends too early, print \`UNFINISHED\`.

## Input
One line with 1 to 100000 brackets.

## Output
Print \`OK\`, a position, or \`UNFINISHED\`.`,
  tests: [['([]{})', 'OK'], ['([)]', '3'], ['(((', 'UNFINISHED'], [']', '1'], ['{[]}()', 'OK']],
}

const change = {
  title: 'Exact change',
  tags: ['dp', 'greedy'],
  statement: `A shop has unlimited notes of **k** different values. Find the fewest notes that make exactly \`s\` taka.

## Input
The first line has \`k\` and \`s\`. The second line has \`k\` note values.

## Output
Print the fewest notes, or \`-1\` if it can't be done.

## Limits
- 1 ≤ k ≤ 50
- 1 ≤ s ≤ 100000`,
  tests: [['3 11\n1 2 5', '3'], ['1 3\n2', '-1'], ['3 6\n1 3 4', '2'], ['2 7\n5 10', '-1'], ['4 63\n1 10 21 25', '3']],
}

const teams = {
  title: 'Fair teams',
  tags: ['sorting', 'greedy'],
  statement: `A coach has an even number of players and wants to form pairs. The gap of a pair is the difference between its two ratings. Make the **sum of all gaps** as small as possible.

## Input
The first line has an even integer \`n\`. The second line has \`n\` ratings.

## Output
Print the smallest possible sum of gaps.

## Limits
- 2 ≤ n ≤ 200000
- 0 ≤ rating ≤ 1000000000`,
  tests: [['4\n5 1 4 2', '2'], ['2\n10 3', '7'], ['6\n1 1 1 1 1 1', '0'], ['4\n1000000000 0 0 1000000000', '0'],
    ['6\n9 1 8 2 7 3', '6']],
}

const bus = {
  title: 'Last bus',
  tags: ['binary search'],
  statement: `Buses leave at **n** known minutes, listed in order. For each of **q** people you know the minute they reach the stop. Print the minute of the first bus they can take, or \`-1\` if the last one has gone.

## Input
The first line has \`n\` and \`q\`. The second line has \`n\` increasing integers. The third line has \`q\` integers.

## Output
Print \`q\` integers, one on each line.

## Limits
- 1 ≤ n, q ≤ 200000`,
  tests: [['3 3\n10 20 30\n5 20 31', '10\n20\n-1'], ['1 1\n7\n7', '7'], ['4 2\n1 2 3 4\n4 5', '4\n-1'],
    ['2 3\n100 200\n1 101 200', '100\n200\n200']],
}

const cheer = {
  title: 'Longest cheer',
  tags: ['strings'],
  statement: `A crowd's cheer is written as a line of lowercase letters. Find the length of the longest stretch where one letter repeats without a break.

## Input
One line with 1 to 200000 lowercase letters.

## Output
Print one integer.`,
  tests: [['goooal', '3'], ['abc', '1'], ['zzzz', '4'], ['aabbbcca', '3']],
}

const rice = {
  title: 'Rice sacks',
  tags: ['prefix sums'],
  statement: `**n** sacks of rice stand in a row. Answer **q** questions, each asking for the total weight from sack \`l\` to sack \`r\`.

## Input
The first line has \`n\` and \`q\`. The second line has \`n\` weights. Each of the next \`q\` lines has \`l\` and \`r\`, counting from 1.

## Output
Print \`q\` integers, one on each line.

## Limits
- 1 ≤ l ≤ r ≤ n ≤ 200000
- 1 ≤ q ≤ 200000
- 0 ≤ weight ≤ 1000000000`,
  tests: [['5 2\n3 1 4 1 5\n1 3\n2 5', '8\n11'], ['1 1\n9\n1 1', '9'], ['3 1\n1000000000 1000000000 1000000000\n1 3', '3000000000']],
}

const tea = {
  title: 'Tea stall',
  tags: ['simulation'],
  statement: `One person runs a tea stall. Customers are served in the order they arrive, and each cup takes a known number of minutes. Find the **total** time that customers spend waiting before their own cup is started.

## Input
The first line has \`n\`. Each of the next \`n\` lines has the arrival minute and the minutes needed for that cup. Arrivals are in order.

## Output
Print the total waiting time in minutes.

## Limits
- 1 ≤ n ≤ 200000
- 0 ≤ arrival, minutes ≤ 1000000000`,
  tests: [['3\n0 5\n1 5\n20 2', '4'], ['1\n3 9', '0'], ['4\n0 10\n0 10\n0 10\n0 10', '60'], ['2\n5 1\n5 1', '1']],
}

const divisors = {
  title: 'Equal rows',
  tags: ['number theory'],
  statement: `A teacher seats **n** students in rows of equal length, with no one left over. Count the different row lengths that work.

## Input
One integer \`n\`.

## Output
Print the number of row lengths.

## Limits
- 1 ≤ n ≤ 1000000000000`,
  tests: [['12', '6'], ['7', '2'], ['1', '1'], ['36', '9'], ['1000000000000', '169']],
}

const islands = {
  title: 'Count the ponds',
  tags: ['graphs', 'grid'],
  statement: `A field is drawn as a grid of \`#\` for water and \`.\` for grass. Water squares that share a side belong to the same pond. Count the ponds.

## Input
The first line has the number of rows and columns. The grid follows.

## Output
Print the number of ponds.

## Limits
- 1 ≤ rows, columns ≤ 1000`,
  tests: [['3 4\n##..\n...#\n#..#', '3'], ['1 1\n.', '0'], ['2 2\n##\n##', '1'], ['3 3\n#.#\n.#.\n#.#', '5']],
}

const powercut = {
  title: 'Power cuts',
  tags: ['sorting', 'intervals'],
  statement: `A log lists **n** power cuts, each with a start and an end minute. Some overlap, because different meters reported them. Find how many minutes the power was off in total.

## Input
The first line has \`n\`. Each of the next \`n\` lines has a start and an end.

## Output
Print the total minutes without power.

## Limits
- 1 ≤ n ≤ 200000
- 0 ≤ start < end ≤ 1000000000`,
  tests: [['3\n1 5\n3 8\n10 12', '9'], ['1\n0 1', '1'], ['2\n1 4\n4 6', '5'], ['3\n0 100\n10 20\n30 40', '100']],
}

export const contests = [
  { level: 'Beginner', minutes: 120, startsIn: -21 * DAY, problems: [lift, parcels, windowSum, stairs] },
  { level: 'Intermediate', minutes: 150, startsIn: -13 * DAY, problems: [teams, brackets, change, roads] },
  { level: 'Beginner', minutes: 120, startsIn: -5 * DAY, problems: [bus, cheer, rice] },
  { level: 'Intermediate', minutes: 180, startsIn: -72, problems: [tea, divisors, islands, powercut] },
  { level: 'Expert', minutes: 150, startsIn: 2 * DAY + 190, problems: [windowSum, stairs, roads] },
  { level: 'Beginner', minutes: 90, startsIn: null, problems: [lift, bus] },
]
