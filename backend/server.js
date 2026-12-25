import mongoose from 'mongoose'
import { createApp } from './app.js'
import connectDB from './config/db.js'
import { assertEnv, env } from './config/env.js'
import { initSandbox } from './judge/sandbox.js'
import { resumePendingSubmissions } from './services/judgeSubmission.js'
import { startRatingScheduler } from './services/rating.js'

try {
  assertEnv()
  await connectDB(env.mongoUri)
} catch (err) {
  console.error('Could not start:', err.message)
  process.exit(1)
}

await initSandbox()

const server = createApp().listen(env.port, () => {
  console.log(`CodeFlow API listening on port ${env.port}`)
})

await resumePendingSubmissions()
const stopRatings = startRatingScheduler()

const shutdown = () => {
  stopRatings()
  server.close(async () => {
    await mongoose.disconnect()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
