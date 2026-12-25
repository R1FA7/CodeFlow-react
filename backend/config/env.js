import dotenv from 'dotenv'

dotenv.config({ quiet: true })

const isProd = process.env.NODE_ENV === 'production'

const list = (value) =>
  (value || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean)

const number = (value, fallback) => {
  const n = Number(value)
  return Number.isFinite(n) && value !== undefined && value !== '' ? n : fallback
}

export const env = {
  isProd,
  port: number(process.env.PORT, 3000),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  // VITE_FRONTEND_URL is the older name and still works.
  frontendUrls: list(process.env.FRONTEND_URL || process.env.VITE_FRONTEND_URL),
  // How many proxies sit in front of the app. Rate limits need the real client IP.
  trustProxy: number(process.env.TRUST_PROXY, isProd ? 1 : 0),
  judge: {
    concurrency: Math.max(1, number(process.env.JUDGE_CONCURRENCY, 2)),
    maxWaiting: number(process.env.JUDGE_MAX_WAITING, 40),
    allowUnsafe: process.env.JUDGE_ALLOW_UNSAFE === 'true',
  },
}

export const assertEnv = () => {
  const missing = []
  if (!env.mongoUri) missing.push('MONGODB_URI')
  if (!env.jwtSecret) missing.push('JWT_SECRET')
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`)
  }
  if (env.jwtSecret.length < 32) {
    console.warn('JWT_SECRET is shorter than 32 characters. Generate a longer one: openssl rand -hex 32')
  }
}
