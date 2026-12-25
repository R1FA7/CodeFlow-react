import { ipKeyGenerator, rateLimit } from 'express-rate-limit'

const minute = 60 * 1000

const limiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test' && !process.env.TEST_RATE_LIMITS,
    handler: (req, res) =>
      res.status(429).json({ success: false, message: options.text, errors: [] }),
    ...options.config,
  })

const perUser = (req) => req.user?.id || ipKeyGenerator(req.ip)

export const globalLimiter = limiter({
  text: 'Too many requests. Wait a minute and try again.',
  config: { windowMs: minute, limit: 300 },
})

export const loginLimiter = limiter({
  text: 'Too many failed logins. Wait 15 minutes and try again.',
  config: { windowMs: 15 * minute, limit: 10, skipSuccessfulRequests: true },
})

export const registerLimiter = limiter({
  text: 'Too many new accounts from this address. Try again in an hour.',
  config: { windowMs: 60 * minute, limit: 10 },
})

export const runLimiter = limiter({
  text: 'You are running code too quickly. Wait a minute and try again.',
  config: { windowMs: minute, limit: 20, keyGenerator: perUser },
})

export const submitLimiter = limiter({
  text: 'You are submitting too quickly. Wait a minute and try again.',
  config: { windowMs: minute, limit: 10, keyGenerator: perUser },
})
