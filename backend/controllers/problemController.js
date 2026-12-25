import Contest from '../models/contest.js'
import Problem from '../models/problem.js'
import Submission from '../models/submission.js'
import { canSeeProblems, contestName, contestState } from '../services/contests.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'

/** How many different people solved each problem. */
export const solversOf = async (problemIds) => {
  const rows = await Submission.aggregate([
    { $match: { message: 'Accepted', problem: { $in: problemIds } } },
    { $group: { _id: { problem: '$problem', user: '$submittedBy' } } },
    { $group: { _id: '$_id.problem', solvedBy: { $sum: 1 } } },
  ])
  return new Map(rows.map((r) => [String(r._id), r.solvedBy]))
}

/** "solved" or "tried" for each problem this person has sent something to. */
export const progressOf = async (user, problemIds) => {
  if (!user) return new Map()
  const mine = { submittedBy: user.doc._id, problem: { $in: problemIds } }
  const [tried, solved] = await Promise.all([
    Submission.distinct('problem', mine),
    Submission.distinct('problem', { ...mine, message: 'Accepted' }),
  ])
  return new Map([...tried.map((id) => [String(id), 'tried']), ...solved.map((id) => [String(id), 'solved'])])
}

export const getPastProblem = async (req, res) => {
  const problem = await Problem.findById(req.params.id).populate('testCases').populate('contest').lean()
  // The same answer whether it is missing or still secret.
  if (!problem || !canSeeProblems(problem.contest, req.user)) throw new ApiError(404, 'Problem not found')

  const { contest } = problem
  const [solvers, progress] = await Promise.all([
    solversOf([problem._id]),
    progressOf(req.user, [problem._id]),
  ])
  res.json(
    new ApiResponse(
      200,
      {
        _id: problem._id,
        id: problem.id,
        title: problem.title,
        statement: problem.statement,
        tags: problem.tags || [],
        rating: problem.rating,
        timeLimitMs: problem.timeLimitMs || 2000,
        samples: problem.testCases.slice(0, problem.samples || 2).map(({ input, output }) => ({ input, output })),
        testCount: problem.testCases.length,
        solvedBy: solvers.get(String(problem._id)) || 0,
        progress: progress.get(String(problem._id)) || null,
        contest: {
          id: contest._id,
          name: contestName(contest),
          round: contest.round,
          level: contest.level,
          state: contestState(contest),
          contestDate: contest.contestDate,
          duration: contest.duration,
          problems: await Problem.find({ contest: contest._id }).select('id title').sort({ id: 1 }).lean(),
        },
      },
      'Fetched problem'
    )
  )
}

export const getAllPastProblems = async (req, res) => {
  const contests = await Contest.find({ published: true }).lean()
  const past = new Map(contests.filter((c) => contestState(c) === 'past').map((c) => [String(c._id), c]))
  const problems = await Problem.find({ contest: { $in: [...past.values()].map((c) => c._id) } })
    .select('id title rating tags contest')
    .lean()

  const ids = problems.map((p) => p._id)
  const [solvers, progress] = await Promise.all([solversOf(ids), progressOf(req.user, ids)])

  const data = problems
    .map((p) => {
      const contest = past.get(String(p.contest))
      return {
        _id: p._id,
        id: p.id,
        title: p.title,
        rating: p.rating,
        tags: p.tags || [],
        round: contest.round,
        level: contest.level,
        solvedBy: solvers.get(String(p._id)) || 0,
        progress: progress.get(String(p._id)) || null,
      }
    })
    .sort((a, b) => b.round - a.round || String(a.id).localeCompare(String(b.id)))
  res.json(new ApiResponse(200, data, 'Fetched problems'))
}
