// npm run make-admin -- <username>
import mongoose from 'mongoose'
import connectDB from '../config/db.js'
import { assertEnv, env } from '../config/env.js'
import User from '../models/user.js'

const username = process.argv[2]
if (!username) {
  console.error('Usage: npm run make-admin -- <username>')
  process.exit(1)
}

assertEnv()
await connectDB(env.mongoUri)
const user = await User.findOneAndUpdate({ username }, { admin: true }, { returnDocument: 'after' })
console.log(user ? `${user.username} is now an admin` : `No account has the username "${username}"`)
await mongoose.disconnect()
