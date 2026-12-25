import { Router } from 'express'
import {
  createSubmission, getAllSubmissions, getSubmission, runOnSamples, runPlayground,
} from '../controllers/submissionController.js'
import { runLimiter, submitLimiter } from '../middlewares/rateLimit.js'
import { optionalAuth, verifyJWT } from '../middlewares/verifyJWT.js'

const submissionRouter = Router()

submissionRouter.get('/', verifyJWT, getAllSubmissions)
submissionRouter.post('/', verifyJWT, submitLimiter, createSubmission)
submissionRouter.post('/playground', optionalAuth, runLimiter, runPlayground)
submissionRouter.post('/run', optionalAuth, runLimiter, runOnSamples)
submissionRouter.get('/:id', verifyJWT, getSubmission)

export { submissionRouter }
