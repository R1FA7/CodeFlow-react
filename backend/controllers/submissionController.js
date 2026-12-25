import { judgeQueue, runOnce, runSamples } from '../judge/judge.js'
import { judgeStatus } from '../judge/sandbox.js'
import Problem from '../models/problem.js'
import Submission from '../models/submission.js'
import { canSeeProblems, contestState, isOwnContest } from '../services/contests.js'
import { judgeSubmission } from '../services/judgeSubmission.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import {
  listSchema, playgroundSubmissionSchema, runSchema, submissionSchema,
} from '../validations/submission.validation.js'

const PAGE_SIZE = 25
const PROBLEM = { path: 'problem', select: 'id title' }

export const getAllSubmissions = async (req, res) => {
  const { page, problem, verdict } = listSchema.parse(req.query)
  const filter = { submittedBy: req.user.id }
  if (problem) filter.problem = problem
  if (verdict === 'accepted') filter.message = 'Accepted'
  if (verdict === 'rejected') Object.assign(filter, { message: { $ne: 'Accepted' }, status: { $nin: ['queued', 'running'] } })

  const [items, total] = await Promise.all([
    Submission.find(filter)
      .select('-code -detail')
      .sort({ submittedAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate(PROBLEM)
      .lean(),
    Submission.countDocuments(filter),
  ])
  res.json(new ApiResponse(200, { items, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), total }, 'Fetched submissions'))
}

export const getSubmission = async (req, res) => {
  const submission = await Submission.findById(req.params.id).populate(PROBLEM).lean()
  const mine = submission?.submittedBy?.toString() === req.user.id
  if (!submission || (!mine && !req.user.admin)) throw new ApiError(404, 'Submission not found')
  res.json(new ApiResponse(200, { status: 'done', ...submission }, 'Fetched submission'))
}

const findOpenProblem = async (id, user, withTests) => {
  const query = Problem.findById(id).populate('contest')
  if (withTests) query.populate('testCases')
  const problem = await query
  if (!problem || !canSeeProblems(problem.contest, user)) throw new ApiError(404, 'Problem not found')
  return problem
}

export const createSubmission = async (req, res) => {
  const { code, language, problem: problemId } = submissionSchema.parse(req.body)
  const problem = await findOpenProblem(problemId, req.user)
  if (!judgeStatus().enabled) throw new ApiError(503, 'Judging is switched off on this server')
  if (judgeQueue.isFull) throw new ApiError(503, 'The judge is busy. Try again in a few seconds.')

  // It counts for the contest only while the contest runs, and never for its setter.
  const counts = contestState(problem.contest) === 'live' && !isOwnContest(problem.contest, req.user)
  const submission = await Submission.create({
    code,
    language,
    problem: problem._id,
    contest: counts ? problem.contest._id : null,
    submittedBy: req.user.id,
    status: 'queued',
    message: 'In queue',
    testsTotal: problem.testCases.length,
  })
  judgeSubmission(submission._id)

  res.status(201).json(new ApiResponse(201, { _id: submission._id, status: 'queued', message: 'In queue' }, 'Submitted'))
}

/** Tries the samples without submitting. */
export const runOnSamples = async (req, res) => {
  const { code, language, problem: problemId } = runSchema.parse(req.body)
  const problem = await findOpenProblem(problemId, req.user, true)
  const result = await runSamples({
    code,
    language,
    timeLimitMs: problem.timeLimitMs || 2000,
    samples: problem.testCases.slice(0, problem.samples || 2),
  })
  res.json(new ApiResponse(200, result, result.message))
}

export const runPlayground = async (req, res) => {
  const { code, language, input } = playgroundSubmissionSchema.parse(req.body)
  const result = await runOnce({ code, language, input })
  res.json(new ApiResponse(200, result, result.message))
}
