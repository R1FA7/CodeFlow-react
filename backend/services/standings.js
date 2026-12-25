const WRONG_ATTEMPT_MINUTES = 20

const isCompileError = (message = '') => message.startsWith('Compilation Error')
const isCounted = (s) =>
  s.message && s.message !== 'Judge error' && !isCompileError(s.message) && (s.status || 'done') === 'done'

/**
 * ICPC rules: most problems solved, then least penalty. Penalty is the minute of
 * each accepted answer plus 20 for every wrong attempt before it. Compile errors
 * are free, and so is anything sent after a problem is solved.
 *
 * `submissions` must be in the order they were sent.
 */
export const computeStandings = ({ contestDate, problemIds, submissions }) => {
  const start = new Date(contestDate).getTime()
  const wanted = new Set(problemIds.map(String))
  const rows = new Map()
  const firstSolver = new Map()

  for (const s of submissions) {
    const problem = String(s.problem)
    if (!s.submittedBy || !wanted.has(problem) || !isCounted(s)) continue
    const user = String(s.submittedBy)
    if (!rows.has(user)) rows.set(user, { user, solved: 0, penalty: 0, lastSolve: 0, cells: {} })
    const row = rows.get(user)
    const cell = (row.cells[problem] ??= { wrong: 0, solvedAt: null, first: false })
    if (cell.solvedAt !== null) continue

    if (s.message !== 'Accepted') {
      cell.wrong++
      continue
    }
    cell.solvedAt = Math.max(0, Math.floor((new Date(s.submittedAt).getTime() - start) / 60_000))
    row.solved++
    row.penalty += cell.solvedAt + cell.wrong * WRONG_ATTEMPT_MINUTES
    row.lastSolve = cell.solvedAt
    if (!firstSolver.has(problem)) {
      firstSolver.set(problem, user)
      cell.first = true
    }
  }

  const sorted = [...rows.values()].sort(
    (a, b) => b.solved - a.solved || a.penalty - b.penalty || a.lastSolve - b.lastSolve
  )
  sorted.forEach((row, i) => {
    const above = sorted[i - 1]
    const tied =
      above && above.solved === row.solved && above.penalty === row.penalty && above.lastSolve === row.lastSolve
    row.rank = tied ? above.rank : i + 1
  })
  return sorted
}

const SOLVED = 50
const WRONG = 5

/** 50 points for each problem solved, minus 5 for each wrong attempt that counted. */
export const ratingChange = (row) =>
  Object.values(row.cells).reduce(
    (sum, cell) => sum + (cell.solvedAt !== null ? SOLVED : 0) - cell.wrong * WRONG,
    0
  )
