import compression from 'compression'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { env } from './config/env.js'
import { sitemap } from './controllers/siteController.js'
import { judgeStatus } from './judge/sandbox.js'
import { checkOrigin } from './middlewares/checkOrigin.js'
import { errorHandler, notFound } from './middlewares/errorHandler.js'
import { globalLimiter } from './middlewares/rateLimit.js'
import { adminRouter } from './routes/adminRouter.js'
import { authRouter } from './routes/authRoutes.js'
import { codeShareRouter } from './routes/codeShareRouter.js'
import { contestRouter } from './routes/contestRouter.js'
import { problemRouter } from './routes/problemRouter.js'
import { submissionRouter } from './routes/submissionRouter.js'
import { userRouter } from './routes/userRouter.js'

export const createApp = () => {
  const app = express()

  app.set('trust proxy', env.trustProxy)
  app.disable('x-powered-by')

  app.use(helmet())
  app.use(cors({ origin: env.frontendUrls, credentials: true, maxAge: 600 }))
  app.use(compression())
  app.use(cookieParser())

  app.get('/', (req, res) => res.json({ name: 'CodeFlow API' }))
  app.get('/healthz', (req, res) => {
    const db = mongoose.connection.readyState === 1
    res.status(db ? 200 : 503).json({ ok: db, judge: judgeStatus().enabled })
  })
  app.get('/sitemap.xml', sitemap)

  app.use('/api', globalLimiter, checkOrigin)

  // A contest proposal carries its test files, so it alone gets a large body.
  app.use('/api/v1/contests', express.json({ limit: '8mb' }), contestRouter)
  app.use(express.json({ limit: '300kb' }))
  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/users', userRouter)
  app.use('/api/v1/problems', problemRouter)
  app.use('/api/v1/codeShare', codeShareRouter)
  app.use('/api/v1/submission', submissionRouter)
  app.use('/api/v1/admin', adminRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
