import { env } from '../config/env.js'
import Contest from '../models/contest.js'
import Problem from '../models/problem.js'
import { contestState } from '../services/contests.js'

/** Lists every public page, so search engines can find each problem and contest. */
export const sitemap = async (req, res) => {
  const site = env.frontendUrls[0] || ''
  const contests = (await Contest.find({ published: true }).select('published contestDate duration').lean())
    .filter((c) => contestState(c) === 'past')
  const problems = await Problem.find({ contest: { $in: contests.map((c) => c._id) } }).select('_id').lean()

  const paths = [
    '/', '/contests', '/problemset', '/leaderboard', '/playground',
    ...contests.map((c) => `/contests/${c._id}`),
    ...problems.map((p) => `/problems/${p._id}`),
  ]
  res
    .type('application/xml')
    .set('Cache-Control', 'public, max-age=3600')
    .send(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n') +
        '\n</urlset>\n'
    )
}
