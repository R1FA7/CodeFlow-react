import Contest from '../models/contest.js'
import Problem from '../models/problem.js'
import Submission from '../models/submission.js'
import TestCase from '../models/testcase.js'
import User from '../models/user.js'
import { canSeeProblems, contestName, contestState } from '../services/contests.js'
import { computeStandings } from '../services/standings.js'
import { publicUser } from '../services/users.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import { contestSchema } from '../validations/contest.validation.js'
import { progressOf } from './problemController.js'

// Only the fields a visitor may see. Never populate a whole user here.
const SETTER = { path: 'setter', select: 'name username' }

const summary = (contest) => ({
  id: contest._id,
  contestName: contestName(contest),
  level: contest.level,
  round: contest.round,
  state: contestState(contest),
  contestDate: contest.contestDate,
  duration: contest.duration,
  problemCount: contest.problems.length,
  setter: publicUser(contest.setter),
})

const participantsOf = async (contestIds) => {
  const rows = await Submission.aggregate([
    { $match: { contest: { $in: contestIds } } },
    { $group: { _id: { contest: '$contest', user: '$submittedBy' } } },
    { $group: { _id: '$_id.contest', count: { $sum: 1 } } },
  ])
  return new Map(rows.map((r) => [String(r._id), r.count]))
}

const listByState = (state, order) => async (req, res) => {
  const contests = (await Contest.find({ published: true }).sort({ contestDate: order }).populate(SETTER).lean())
    .filter((c) => contestState(c) === state)
  const participants = state === 'upcoming' ? new Map() : await participantsOf(contests.map((c) => c._id))
  const data = contests.map((c) => ({ ...summary(c), participants: participants.get(String(c._id)) || 0 }))
  res.json(new ApiResponse(200, data, 'Fetched contests'))
}

export const getPastContests = listByState('past', -1)
export const getCurrentContest = listByState('live', 1)
export const getUpcomingContests = listByState('upcoming', 1)

/** A setter's own contests, including ones still waiting for approval. */
export const getMyContests = async (req, res) => {
  const contests = await Contest.find({ setter: req.user.id }).sort({ round: -1 }).populate(SETTER).lean()
  res.json(new ApiResponse(200, contests.map((c) => ({ ...summary(c), proposedDate: c.proposedDate })), 'Fetched your contests'))
}

export const getContest = async (req, res) => {
  const contest = await Contest.findById(req.params.id).populate(SETTER).lean()
  const visible = canSeeProblems(contest, req.user)
  if (!contest || (contestState(contest) === 'pending' && !visible)) throw new ApiError(404, 'Contest not found')

  const problems = visible
    ? await Problem.find({ contest: contest._id }).select('id title tags').sort({ id: 1 }).lean()
    : []
  const progress = await progressOf(req.user, problems.map((p) => p._id))

  res.json(
    new ApiResponse(
      200,
      {
        ...summary(contest),
        problems: problems.map((p) => ({ ...p, progress: progress.get(String(p._id)) || null })),
        // Lets the page count down correctly on a computer whose clock is off.
        serverTime: new Date(),
      },
      'Fetched contest'
    )
  )
}

export const getStandings = async (req, res) => {
  const contest = await Contest.findById(req.params.id).lean()
  if (!contest || !['live', 'past'].includes(contestState(contest))) {
    throw new ApiError(404, 'Standings open when the contest starts')
  }
  const [problems, submissions] = await Promise.all([
    Problem.find({ contest: contest._id }).select('id title').sort({ id: 1 }).lean(),
    Submission.find({ contest: contest._id })
      .select('submittedBy problem message status submittedAt')
      .sort({ submittedAt: 1 })
      .lean(),
  ])
  const rows = computeStandings({
    contestDate: contest.contestDate,
    problemIds: problems.map((p) => p._id),
    submissions: submissions.filter((s) => String(s.submittedBy) !== String(contest.setter)),
  })
  const users = await User.find({ _id: { $in: rows.map((r) => r.user) } }).select('name username').lean()
  const byId = new Map(users.map((u) => [String(u._id), u]))

  res.json(
    new ApiResponse(
      200,
      {
        problems,
        rows: rows
          .filter((r) => byId.has(r.user))
          .map(({ rank, solved, penalty, cells, user }) => ({ rank, solved, penalty, cells, ...publicUser(byId.get(user)) })),
      },
      'Fetched standings'
    )
  )
}

export const createContest = async (req, res) => {
  const { level, problems, contestDate, duration } = contestSchema.parse(req.body)

  // Counting contests would reuse a number after one is rejected.
  const latest = await Contest.findOne().sort({ round: -1 }).select('round').lean()
  const contest = new Contest({
    level,
    duration,
    round: (latest?.round || 0) + 1,
    setter: req.user.id,
    proposedDate: contestDate,
    published: false,
  })

  const testIds = []
  try {
    for (const [i, problem] of problems.entries()) {
      const tests = await TestCase.insertMany(problem.testCases)
      testIds.push(...tests.map((t) => t._id))
      const saved = await Problem.create({
        id: String.fromCharCode(65 + i),
        title: problem.title,
        statement: problem.statement,
        contest: contest._id,
        testCases: tests.map((t) => t._id),
        samples: Math.min(problem.samples, tests.length),
        tags: problem.tags,
        timeLimitMs: problem.timeLimitMs,
        checker: 'default',
      })
      contest.problems.push(saved._id)
    }
    await contest.save()
  } catch (err) {
    // Leave no half-saved contest behind.
    await Problem.deleteMany({ contest: contest._id })
    await TestCase.deleteMany({ _id: { $in: testIds } })
    throw err
  }

  res.status(201).json(new ApiResponse(201, { id: contest._id, contestName: contestName(contest) }, 'Contest sent for review'))
}
