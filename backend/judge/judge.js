import { chmod, writeFile } from 'fs/promises'
import path from 'path'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
import { LANGUAGES, normalizeLanguage } from './languages.js'
import { SlotQueue } from './queue.js'
import { judgeStatus, withBox } from './sandbox.js'

export const judgeQueue = new SlotQueue(env.judge.concurrency, env.judge.maxWaiting)

const COMPILE_MS = 20_000
const clip = (text, max = 4000) => (text.length > max ? `${text.slice(0, max)}\n… (cut short)` : text)

// Spaces at line ends and blank lines at the end don't matter, as on other judges.
const tidy = (text) =>
  text.replace(/\r\n/g, '\n').split('\n').map((line) => line.trimEnd()).join('\n').trimEnd()

export const sameOutput = (actual, expected) => tidy(actual) === tidy(expected)

const SIGNALS = {
  SIGSEGV: 'Segmentation fault: the program read or wrote memory it does not own',
  SIGABRT: 'The program aborted itself, often after running out of memory',
  SIGFPE: 'Arithmetic error, usually a division by zero',
}

const failure = (r) => {
  if (r.missing) return 'Judge error'
  if (r.timedOut) return 'Time limit exceeded'
  if (r.tooMuchOutput) return 'Output limit exceeded'
  // The CPU limit ends a program with SIGXCPU or SIGKILL.
  if (r.signal === 'SIGXCPU' || r.exitCode === 152) return 'Time limit exceeded'
  if (r.exitCode !== 0) return 'Runtime Error'
  return null
}

/** Compiles once, then hands `job` a function that runs the program on one input. */
const withProgram = async ({ code, language, timeLimitMs, force }, job) => {
  if (!judgeStatus().enabled) throw new ApiError(503, 'Running code is switched off on this server')
  const lang = LANGUAGES[normalizeLanguage(language)]
  if (!lang) throw new ApiError(400, 'Unsupported language')

  const plan = lang.prepare(code)
  if (plan.error) return { message: 'Compilation Error', detail: plan.error }

  return judgeQueue.run(
    (slot) =>
      withBox(slot, async ({ dir, run }) => {
        const source = path.join(dir, plan.file)
        await writeFile(source, code)
        await chmod(source, 0o644)

        if (plan.compile) {
          const c = await run(plan.compile, { timeoutMs: COMPILE_MS, memoryMb: 1024, addressSpace: lang.addressSpace })
          if (c.missing) return { message: 'Judge error', detail: `${plan.compile[0]} is not installed on this server` }
          if (c.timedOut) return { message: 'Compilation Error', detail: 'Compiling took longer than 20 seconds' }
          if (c.exitCode !== 0) return { message: 'Compilation Error', detail: clip(c.stderr || c.stdout) }
        }

        const timeoutMs = Math.round(timeLimitMs * lang.timeFactor)
        return job(async (input) => {
          const r = await run(plan.run(dir), { input, timeoutMs, addressSpace: lang.addressSpace })
          return { ...r, failure: failure(r) }
        })
      }),
    { force }
  )
}

/**
 * Judges against every test and stops at the first one that fails. Error output is
 * kept only for the samples: a program could print a hidden test into it and read it back.
 */
export const judge = ({ testCases, sampleCount = 0, onTest, ...program }) =>
  withProgram({ ...program, force: true }, async (exec) => {
    let slowest = 0
    for (let i = 0; i < testCases.length; i++) {
      await onTest?.(i)
      const r = await exec(`${testCases[i].input}\n`)
      slowest = Math.max(slowest, r.timeMs)
      const verdict = r.failure || (sameOutput(r.stdout, testCases[i].output) ? null : 'Wrong answer')
      if (verdict === 'Judge error') return { message: verdict, detail: r.stderr }
      if (verdict) {
        return {
          message: `${verdict} on test case ${i + 1}`,
          testsPassed: i,
          timeMs: slowest,
          detail: verdict === 'Runtime Error' ? (i < sampleCount && clip(r.stderr)) || SIGNALS[r.signal] : undefined,
        }
      }
    }
    return { message: 'Accepted', testsPassed: testCases.length, timeMs: slowest }
  })

/** Runs each sample and reports what came out, for the Run button. */
export const runSamples = ({ samples, ...program }) =>
  withProgram(program, async (exec) => {
    const results = []
    for (const { input, output } of samples) {
      const r = await exec(`${input}\n`)
      results.push({
        input,
        expected: output,
        actual: clip(r.stdout),
        stderr: clip(r.stderr) || SIGNALS[r.signal] || '',
        timeMs: r.timeMs,
        verdict: r.failure || (sameOutput(r.stdout, output) ? 'Accepted' : 'Wrong answer'),
      })
    }
    return { message: 'OK', results }
  })

/** One run with free input, for the playground. */
export const runOnce = ({ input, ...program }) =>
  withProgram({ timeLimitMs: 2000, ...program }, async (exec) => {
    const r = await exec(input)
    return {
      message: r.failure || 'OK',
      stdout: clip(r.stdout, 64_000),
      stderr: clip(r.stderr) || SIGNALS[r.signal] || '',
      exitCode: r.exitCode,
      timeMs: r.timeMs,
    }
  })
