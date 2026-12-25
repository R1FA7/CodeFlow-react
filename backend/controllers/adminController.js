import { z } from 'zod'
import Contest from '../models/contest.js'
import Problem from '../models/problem.js'
import TestCase from '../models/testcase.js'
import User from '../models/user.js'
import { contestName } from '../services/contests.js'
import { publicUser } from '../services/users.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import { contains } from '../utils/match.js'
import { scheduleSchema } from '../validations/contest.validation.js'

export const getAllContests = async (req, res) => {
  const contests = await Contest.find({ published: false })
    .sort({ round: 1 })
    .populate('problems')
    .populate('setter', 'name username')
    .lean()

  const data = contests.map((contest) => ({
    contestId: contest._id,
    contestName: contestName(contest),
    level: contest.level,
    duration: contest.duration,
    proposedDate: contest.proposedDate || null,
    setter: publicUser(contest.setter),
    problems: contest.problems.map((p) => ({
      charId: p.id,
      problemId: p._id,
      problemTitle: p.title,
      statement: p.statement,
      tags: p.tags || [],
      testCount: p.testCases.length,
    })),
  }))
  res.json(new ApiResponse(200, data, 'Fetched contests waiting for review'))
}

export const acceptContest = async (req, res) => {
  const { date } = scheduleSchema.parse(req.body || {})
  const contest = await Contest.findOneAndUpdate(
    { _id: req.params.id, published: false },
    { published: true, contestDate: date },
    { returnDocument: 'after' }
  )
  if (!contest) throw new ApiError(404, 'That contest is no longer waiting for review')
  res.json(new ApiResponse(200, { id: contest._id, contestDate: contest.contestDate }, 'Contest scheduled'))
}

export const rejectContest = async (req, res) => {
  // Only one that never ran. Deleting a published contest would take people's results with it.
  const contest = await Contest.findOneAndDelete({ _id: req.params.id, published: false })
  if (!contest) throw new ApiError(404, 'That contest is no longer waiting for review')

  const problems = await Problem.find({ contest: contest._id }).select('testCases').lean()
  await TestCase.deleteMany({ _id: { $in: problems.flatMap((p) => p.testCases || []) } })
  await Problem.deleteMany({ contest: contest._id })
  res.json(new ApiResponse(200, null, 'Contest rejected'))
}

export const searchUsers = async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 60)
  const filter = q ? { $or: [{ username: contains(q) }, { name: contains(q) }] } : { setter: true }
  const users = await User.find(filter).select('name username admin setter').sort({ username: 1 }).limit(20).lean()
  res.json(new ApiResponse(200, users, 'Fetched people'))
}

export const setSetter = async (req, res) => {
  const { setter } = z.object({ setter: z.boolean() }).parse(req.body || {})
  const user = await User.findByIdAndUpdate(req.params.id, { setter }, { returnDocument: 'after' })
  if (!user) throw new ApiError(404, 'That person no longer exists')
  res.json(new ApiResponse(200, { setter: user.setter }, setter ? `${user.name} can host contests` : `${user.name} can no longer host contests`))
}
