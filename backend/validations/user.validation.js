import { z } from 'zod'

const name = z.string().trim().min(2, 'Name needs at least 2 characters').max(60, 'Name is too long')
const username = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_.-]{3,24}$/, 'Username takes 3 to 24 letters, numbers, dots, dashes or underscores')
const email = z.email('Enter a valid email address').max(120).transform((v) => v.toLowerCase())
// bcrypt ignores everything after 72 bytes.
const newPassword = z
  .string()
  .min(8, 'Password needs at least 8 characters')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Password is too long')

export const loginSchema = z.object({
  login: z.string('Enter your username or email').trim().min(1, 'Enter your username or email').max(120),
  password: z.string('Enter your password').min(1, 'Enter your password').max(200),
})

export const signupSchema = z.object({ name, username, email, password: newPassword })

export const updateMeSchema = z
  .object({
    name: name.optional(),
    username: username.optional(),
    email: email.optional(),
    currentPassword: z.string().max(200).optional(),
    password: newPassword.optional(),
    confirmPassword: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, 'The new passwords do not match')
