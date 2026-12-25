import { z } from 'zod'
import { LANGUAGE_INPUTS, normalizeLanguage } from '../judge/languages.js'

const code = z.string('Write some code first').min(1, 'Write some code first').max(65_536, 'Code can be up to 64 KB')
// Only known names get through. The language also decides a file name.
const language = z.enum(LANGUAGE_INPUTS, 'Unsupported language').transform(normalizeLanguage)
const input = z.string().max(200_000, 'Input can be up to 200 KB')
const problem = z.string('Unknown problem').regex(/^[a-f\d]{24}$/i, 'Unknown problem')

export const submissionSchema = z.object({ code, language, problem })
export const runSchema = z.object({ code, language, problem })
export const playgroundSubmissionSchema = z.object({ code, language, input: input.optional().default('') })

export const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  problem: problem.optional().catch(undefined),
  verdict: z.enum(['accepted', 'rejected']).optional().catch(undefined),
})
