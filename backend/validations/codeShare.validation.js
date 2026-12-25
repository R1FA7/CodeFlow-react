import { z } from 'zod'
import { LANGUAGE_INPUTS, normalizeLanguage } from '../judge/languages.js'

export const codeShareSchema = z.object({
  description: z.string().trim().max(120, 'Title can be up to 120 characters').optional().default(''),
  language: z.enum(LANGUAGE_INPUTS, 'Unsupported language').transform(normalizeLanguage),
  code: z.string().min(1, 'Write some code first').max(65_536, 'Code can be up to 64 KB'),
  stdin: z.string().max(200_000).optional().default(''),
})
