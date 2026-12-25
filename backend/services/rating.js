import Contest from '../models/contest.js'
import Problem from '../models/problem.js'
import Submission from '../models/submission.js'
import Transaction from '../models/transaction.js'
import User from '../models/user.js'
import { contestState, endOf } from './contests.js'
import { computeStandings, ratingChange } from './standings.js'

const VERSION = 2

const ratingsOf = async (userIds) => {
  const rows = await Transaction.find({ user: { $in: userIds } }).select('user delta').lean()
  const totals = new Map()
  for (const t of rows) totals.set(String(t.user), (totals.get(String(t.user)) || 0) + (t.delta || 0))
  return totals
}

const median = (numbers) => {
  const sorted = [...numbers].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

/** A problem is rated by the typical rating of the people who solved it. */
const rateProblems = async (contest) => {
  for (const problemId of contest.problems) {
    const solvers = await Submission.distinct('submittedBy', { problem: problemId, message: 'Accepted' })
    const ratings = [...(await ratingsOf(solvers)).values()].filter((r) => r > 0)
    if (ratings.length) await Problem.updateOne({ _id: problemId }, { rating: median(ratings) })
  }
}

/** Safe to run twice: it sets each person's change for the contest and never adds to it. */
export const rateContest = async (contest) => {
  // Contests rated by the old scheduler keep the result they already have.
  const legacy = await Transaction.exists({ contest: contest._id, version: { $ne: VERSION } })
  if (!legacy) {
    const submissions = await Submission.find({ contest: contest._id })
      .select('submittedBy problem message status submittedAt')
      .sort({ submittedAt: 1 })
      .lean()
    // Wait for the judge to catch up.
    if (submissions.some((s) => ['queued', 'running'].includes(s.status))) return false

    const rows = computeStandings({
      contestDate: contest.contestDate,
      problemIds: contest.problems,
      submissions: submissions.filter((s) => String(s.submittedBy) !== String(contest.setter)),
    })
    for (const row of rows) {
      const transaction = await Transaction.findOneAndUpdate(
        { contest: contest._id, user: row.user },
        { $set: { delta: ratingChange(row), version: VERSION } },
        { upsert: true, returnDocument: 'after' }
      )
      await User.updateOne({ _id: row.user }, { $addToSet: { transactions: transaction._id } })
    }
    await rateProblems(contest)
  }
  await Contest.updateOne({ _id: contest._id }, { rated: true })
  return true
}

export const rateFinishedContests = async () => {
  const waiting = await Contest.find({ published: true, rated: { $ne: true } })
  const finished = waiting.filter((c) => contestState(c) === 'past').sort((a, b) => endOf(a) - endOf(b))
  for (const contest of finished) {
    if (await rateContest(contest)) console.log(`Rated contest ${contest._id}`)
  }
  return finished.length
}

/**
 * Checks every minute instead of booking a job for the exact end time, so a free
 * host that sleeps catches up as soon as it wakes.
 */
export const startRatingScheduler = () => {
  let busy = false
  const tick = async () => {
    if (busy) return
    busy = true
    try {
      await rateFinishedContests()
    } catch (err) {
      console.error('Rating failed, will retry:', err.message)
    } finally {
      busy = false
    }
  }
  tick()
  const timer = setInterval(tick, 60_000)
  return () => clearInterval(timer)
}
