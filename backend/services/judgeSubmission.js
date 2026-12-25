import { judge } from '../judge/judge.js'
import Problem from '../models/problem.js'
import Submission from '../models/submission.js'

/** Judges a saved submission in the background and records each step for the page to follow. */
export const judgeSubmission = async (submissionId) => {
  const submission = await Submission.findById(submissionId)
  if (!submission || submission.status === 'done') return

  let result
  try {
    const problem = await Problem.findById(submission.problem).populate('testCases')
    if (!problem) throw new Error('The problem no longer exists')
    const total = problem.testCases.length
    let lastWrite = 0
    result = await judge({
      code: submission.code,
      language: submission.language,
      timeLimitMs: problem.timeLimitMs || 2000,
      testCases: problem.testCases,
      sampleCount: problem.samples || 2,
      onTest: async (i) => {
        // Twice a second is as often as anyone can read it.
        if (i > 0 && Date.now() - lastWrite < 500) return
        lastWrite = Date.now()
        await Submission.updateOne({ _id: submissionId }, { status: 'running', testsPassed: i, testsTotal: total })
      },
    })
    result.testsTotal = total
  } catch (err) {
    console.error('Judging failed:', err.message)
    result = { message: 'Judge error', detail: 'The judge could not finish. Submit again.' }
  }

  await Submission.updateOne({ _id: submissionId }, { $set: { ...result, status: 'done' } })
}

/** Picks up whatever was in line when the server last stopped. */
export const resumePendingSubmissions = async () => {
  const pending = await Submission.find({ status: { $in: ['queued', 'running'] } }).select('_id').sort({ submittedAt: 1 })
  for (const { _id } of pending) judgeSubmission(_id)
  if (pending.length) console.log(`Resuming ${pending.length} submissions`)
}
