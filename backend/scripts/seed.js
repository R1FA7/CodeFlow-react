// npm run seed
// Fills an EMPTY database with sample people, contests and problems so there is
// something to look at. It refuses to touch a database that already has accounts.
import { randomBytes } from 'crypto'
import mongoose from 'mongoose'
import connectDB from '../config/db.js'
import { assertEnv, env } from '../config/env.js'
import Contest from '../models/contest.js'
import Problem from '../models/problem.js'
import Submission from '../models/submission.js'
import TestCase from '../models/testcase.js'
import User from '../models/user.js'
import { rateFinishedContests } from '../services/rating.js'
import { contests } from './seedData.js'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

export const seed = async (password) => {
  const person = (name, username, extra = {}) =>
    User.create({ name, username, email: `${username}@example.com`, password, ...extra })

  const admin = await person('Site Admin', 'admin', { admin: true })
  const setter = await person('Tahsin Alam', 'tahsin', { setter: true })
  const people = []
  for (const [name, username] of [
    ['Nusrat Jahan', 'nusrat'], ['Rafi Chowdhury', 'rafi'], ['Mehedi Hasan', 'mehedi'],
    ['Priya Das', 'priya'], ['Sadia Islam', 'sadia'], ['Arif Rahman', 'arif'],
  ]) people.push(await person(name, username))

  let seedValue = 7
  const random = () => (seedValue = (seedValue * 16807) % 2147483647) / 2147483647

  for (const [index, spec] of contests.entries()) {
    const start = spec.startsIn === null ? null : new Date(Date.now() + spec.startsIn * MINUTE)
    const contest = new Contest({
      level: spec.level, round: index + 1, setter: setter._id, duration: spec.minutes * MINUTE,
      contestDate: start, proposedDate: start ? null : new Date(Date.now() + 9 * DAY), published: !!start,
    })
    for (const [i, p] of spec.problems.entries()) {
      const tests = await TestCase.insertMany(p.tests.map(([input, output]) => ({ input, output })))
      const saved = await Problem.create({
        id: String.fromCharCode(65 + i), title: p.title, statement: p.statement, tags: p.tags,
        contest: contest._id, testCases: tests.map((t) => t._id), samples: Math.min(2, tests.length),
        timeLimitMs: 2000, checker: 'default',
      })
      contest.problems.push(saved._id)
    }
    await contest.save()
    if (!start || start > new Date()) continue

    // Invented results: later problems are harder, earlier people are stronger.
    const elapsed = Math.min(spec.minutes, (Date.now() - start) / MINUTE)
    const rows = []
    for (const [rank, user] of people.entries()) {
      if (random() < 0.12) continue
      let clock = 2
      for (const [i, problem] of contest.problems.entries()) {
        const chance = 1.05 - rank * 0.09 - i * 0.17
        const tries = 1 + Math.floor(random() * 2.4)
        for (let t = 0; t < tries; t++) {
          clock += 3 + random() * (9 + i * 7)
          if (clock > elapsed) break
          const solved = t === tries - 1 && random() < chance
          rows.push({
            code: '// Sample data, not a real answer', language: ['cpp', 'py', 'java'][rank % 3],
            problem, contest: contest._id, submittedBy: user._id, status: 'done',
            submittedAt: new Date(start.getTime() + clock * MINUTE),
            message: solved ? 'Accepted' : `Wrong answer on test case ${2 + Math.floor(random() * 2)}`,
            timeMs: Math.round(12 + random() * 180), testsPassed: 1, testsTotal: 4,
          })
        }
      }
    }
    await Submission.insertMany(rows)
  }
  await rateFinishedContests()
  return { admin, setter, people }
}

const runDirectly = process.argv[1]?.endsWith('seed.js')
if (runDirectly) {
  assertEnv()
  await connectDB(env.mongoUri)
  if (await User.estimatedDocumentCount()) {
    console.error('This database already has accounts, so nothing was added. Use an empty database.')
    process.exitCode = 1
  } else {
    const password = process.env.SEED_PASSWORD || randomBytes(9).toString('base64url')
    await seed(password)
    console.log(`Sample data added. Log in as "admin", "tahsin" (contest setter) or "nusrat" with the password: ${password}`)
  }
  await mongoose.disconnect()
}
