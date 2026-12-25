import Submission from '../models/submission.js'
import Transaction from '../models/transaction.js'
import { contestName } from './contests.js'

export const HOST_RATING = 100

export const canHost = async (user) => user.admin || user.setter || (await user.rating()) >= HOST_RATING

export const publicUser = (user) => (user ? { name: user.name, username: user.username } : null)

export const accountOf = async (user) => {
  const rating = await user.rating()
  return {
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    admin: !!user.admin,
    setter: !!(user.admin || user.setter || rating >= HOST_RATING),
    rating,
  }
}

const DAY = 24 * 60 * 60 * 1000

/** Everything a profile page shows. Holds nothing private. */
export const buildProfile = async (user, utcOffsetMinutes = 0) => {
  const since = new Date(Date.now() - 371 * DAY)
  const [transactions, accepted, recent, languages] = await Promise.all([
    Transaction.find({ user: user._id }).populate('contest', 'contestDate level round').lean(),
    Submission.distinct('problem', { submittedBy: user._id, message: 'Accepted' }),
    Submission.find({ submittedBy: user._id, submittedAt: { $gte: since } }).select('submittedAt message').lean(),
    Submission.distinct('language', { submittedBy: user._id, message: 'Accepted' }),
  ])

  let rating = 0
  const ratingHistory = transactions
    .filter((t) => t.contest)
    .sort((a, b) => new Date(a.contest.contestDate) - new Date(b.contest.contestDate))
    .map((t) => {
      rating += t.delta || 0
      return {
        contestId: t.contest._id,
        contestName: contestName(t.contest),
        contestDate: t.contest.contestDate,
        delta: t.delta || 0,
        rating,
      }
    })

  // Days are counted in the viewer's own time zone.
  const activity = {}
  for (const s of recent) {
    const day = new Date(new Date(s.submittedAt).getTime() + utcOffsetMinutes * 60_000).toISOString().slice(0, 10)
    activity[day] = (activity[day] || 0) + 1
  }

  return {
    ...publicUser(user),
    overview: {
      rating: transactions.reduce((sum, t) => sum + (t.delta || 0), 0),
      peak: Math.max(0, ...ratingHistory.map((h) => h.rating)),
      admin: !!user.admin,
      contestCount: transactions.length,
      solvedProblemsCount: accepted.length,
    },
    ratingHistory,
    activity,
    languages,
  }
}
