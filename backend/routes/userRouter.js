import { Router } from 'express'
import { getLeaderboard, getProfile } from '../controllers/userController.js'

const userRouter = Router()

userRouter.get('/leaderboard', getLeaderboard)
userRouter.get('/profile/:username', getProfile)

export { userRouter }
