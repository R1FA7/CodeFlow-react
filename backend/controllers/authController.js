import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import User from '../models/user.js'
import { accountOf, buildProfile } from '../services/users.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import { matchName } from '../utils/match.js'
import { offsetFrom } from '../utils/offset.js'
import { loginSchema, signupSchema, updateMeSchema } from '../validations/user.validation.js'

const DAY = 24 * 60 * 60 * 1000

const cookieOptions = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  path: '/',
}

const startSession = (res, user) => {
  const token = jwt.sign({ id: user._id, v: user.tokenVersion || 0 }, env.jwtSecret, { expiresIn: '7d' })
  res.cookie('token', token, { ...cookieOptions, maxAge: 7 * DAY })
}

// Compared against when the account doesn't exist, so both answers take equally long.
const DUMMY_HASH = bcrypt.hashSync('no such account', 10)

export const signUp = async (req, res) => {
  const { name, username, email, password } = signupSchema.parse(req.body)

  if (await User.exists({ email: matchName(email) })) throw new ApiError(409, 'That email already has an account')
  if (await User.exists({ username: matchName(username) })) throw new ApiError(409, 'That username is taken')

  const user = await User.create({ name, username, email, password })
  startSession(res, user)
  res.status(201).json(new ApiResponse(201, await accountOf(user), 'Account created'))
}

export const login = async (req, res) => {
  const { login, password } = loginSchema.parse(req.body)

  const user = await User.findOne(
    login.includes('@') ? { email: matchName(login) } : { username: matchName(login) }
  )
  const matched = await bcrypt.compare(password, user?.password || DUMMY_HASH)
  if (!user || !matched) throw new ApiError(401, 'Wrong username or password')

  startSession(res, user)
  res.json(new ApiResponse(200, await accountOf(user), 'Logged in'))
}

export const logout = (req, res) => {
  res.clearCookie('token', cookieOptions)
  res.json(new ApiResponse(200, null, 'Logged out'))
}

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.id)
  if (!user) throw new ApiError(401, 'Log in to continue')
  res.json(new ApiResponse(200, await accountOf(user), 'Fetched user'))
}

export const updateMe = async (req, res) => {
  const filled = Object.fromEntries(
    Object.entries(req.body || {}).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
  const { name, username, email, currentPassword, password } = updateMeSchema.parse(filled)

  const user = await User.findById(req.user.id)
  if (!user) throw new ApiError(401, 'Log in to continue')

  const emailChanged = email && email !== user.email
  if (emailChanged || password) {
    if (!currentPassword) throw new ApiError(400, 'Enter your current password to change your email or password')
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      throw new ApiError(400, 'Your current password is wrong')
    }
  }

  const others = { _id: { $ne: user._id } }
  if (emailChanged && (await User.exists({ ...others, email: matchName(email) }))) {
    throw new ApiError(409, 'That email already has an account')
  }
  if (username && (await User.exists({ ...others, username: matchName(username) }))) {
    throw new ApiError(409, 'That username is taken')
  }

  if (name) user.name = name
  if (username) user.username = username
  if (email) user.email = email
  if (password) {
    user.password = password
    user.tokenVersion = (user.tokenVersion || 0) + 1
  }
  if (!user.isModified()) throw new ApiError(400, 'Nothing to change')

  await user.save()
  if (password) startSession(res, user)
  res.json(new ApiResponse(200, await accountOf(user), password ? 'Password changed' : 'Profile saved'))
}

export const getUserOverview = async (req, res) => {
  const user = await User.findById(req.user.id)
  if (!user) throw new ApiError(401, 'Log in to continue')
  res.json(new ApiResponse(200, await buildProfile(user, offsetFrom(req)), 'Fetched overview'))
}
