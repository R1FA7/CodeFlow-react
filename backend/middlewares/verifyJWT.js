import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import User from '../models/user.js'
import { ApiError } from '../utils/ApiError.js'

const readUser = async (req) => {
  const { token } = req.cookies
  if (!token) return null
  let decoded
  try {
    decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
  } catch {
    return null
  }
  const user = await User.findById(decoded.id).select('username admin setter tokenVersion transactions')
  // Changing the password bumps tokenVersion, which signs out every other device.
  if (!user || (user.tokenVersion || 0) !== (decoded.v || 0)) return null
  return { id: user._id.toString(), username: user.username, admin: !!user.admin, doc: user }
}

export const verifyJWT = async (req, res, next) => {
  req.user = await readUser(req)
  if (!req.user) throw new ApiError(401, 'Log in to continue')
  next()
}

// For pages anyone can open but that show more to someone logged in.
export const optionalAuth = async (req, res, next) => {
  req.user = await readUser(req)
  next()
}
