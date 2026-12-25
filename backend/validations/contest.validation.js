import { z } from 'zod'
import { LEVELS } from '../models/contest.js'

const MINUTE = 60 * 1000

const optionalDate = z
  .union([z.literal(''), z.null(), z.coerce.date('Pick a valid date')])
  .optional()
  .transform((v) => v || null)

const problem = z
  .object({
    title: z.string().trim().min(1, 'Every problem needs a title').max(120),
    statement: z.string().trim().min(1, 'Every problem needs a statement').max(20_000),
    samples: z.number().int().min(1).max(5).optional().default(2),
    timeLimitMs: z.number().int().min(500).max(10_000).optional().default(2000),
    tags: z.array(z.string().trim().toLowerCase().min(1).max(24)).max(6).optional().default([]),
    testCases: z
      .array(z.object({ input: z.string(), output: z.string() }))
      .min(1, 'Every problem needs at least one test case')
      .max(100, 'A problem can have up to 100 test cases'),
  })

export const contestSchema = z.object({
  level: z.enum(LEVELS, 'Pick a level'),
  contestDate: optionalDate,
  duration: z
    .number('Enter a duration')
    .min(10 * MINUTE, 'A contest runs for at least 10 minutes')
    .max(24 * 60 * MINUTE, 'A contest runs for at most 24 hours'),
  problems: z.array(problem).min(1, 'Add at least one problem').max(26, 'A contest can have up to 26 problems'),
})

export const scheduleSchema = z.object({
  date: z.coerce
    .date('Pick a date and time')
    .refine((d) => d.getTime() > Date.now() - 5 * MINUTE, 'Pick a time in the future'),
})
