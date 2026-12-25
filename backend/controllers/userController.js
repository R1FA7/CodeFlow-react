import Submission from '../models/submission.js'
import Transaction from '../models/transaction.js'
import User from '../models/user.js'
import { buildProfile, publicUser } from '../services/users.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import { matchName } from '../utils/match.js'
import { offsetFrom } from '../utils/offset.js'

export const getProfile = async (req, res) => {
  const user = await User.findOne({ username: matchName(req.params.username) })
  if (!user) throw new ApiError(404, 'No one has that username')
  res.json(new ApiResponse(200, await buildProfile(user, offsetFrom(req)), 'Fetched profile'))
}

export const getLeaderboard = async (req, res) => {
  const totals = await Transaction.aggregate([
    { $group: { _id: '$user', rating: { $sum: '$delta' }, contests: { $sum: 1 } } },
    { $sort: { rating: -1, contests: 1 } },
    { $limit: 100 },
  ])
  const ids = totals.map((t) => t._id)
  const [users, solvedPairs] = await Promise.all([
    User.find({ _id: { $in: ids } }).select('name username').lean(),
    Submission.aggregate([
      { $match: { submittedBy: { $in: ids }, message: 'Accepted' } },
      { $group: { _id: { user: '$submittedBy', problem: '$problem' } } },
      { $group: { _id: '$_id.user', solved: { $sum: 1 } } },
    ]),
  ])
  const byId = new Map(users.map((u) => [String(u._id), u]))
  const solved = new Map(solvedPairs.map((s) => [String(s._id), s.solved]))

  let rank = 0
  const rows = totals
    .filter((t) => byId.has(String(t._id)))
    .map((t, i, all) => {
      if (i === 0 || all[i - 1].rating !== t.rating) rank = i + 1
      return {
        rank,
        ...publicUser(byId.get(String(t._id))),
        rating: t.rating,
        contests: t.contests,
        solved: solved.get(String(t._id)) || 0,
      }
    })
  res.json(new ApiResponse(200, rows, 'Fetched leaderboard'))
}
