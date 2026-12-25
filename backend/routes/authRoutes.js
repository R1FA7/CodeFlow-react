import { Router } from 'express'
import { getMe, getUserOverview, login, logout, signUp, updateMe } from '../controllers/authController.js'
import { loginLimiter, registerLimiter } from '../middlewares/rateLimit.js'
import { verifyJWT } from '../middlewares/verifyJWT.js'

const authRouter = Router()

authRouter.post('/login', loginLimiter, login)
authRouter.post('/register', registerLimiter, signUp)
authRouter.post('/logout', logout)
authRouter.get('/', verifyJWT, getMe)
authRouter.post('/me', verifyJWT, loginLimiter, updateMe)
authRouter.get('/overview', verifyJWT, getUserOverview)

export { authRouter }
