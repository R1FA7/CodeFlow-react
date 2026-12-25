import { Router } from 'express'
import { getAllPastProblems, getPastProblem } from '../controllers/problemController.js'
import { optionalAuth } from '../middlewares/verifyJWT.js'

const problemRouter = Router()

problemRouter.get('/', optionalAuth, getAllPastProblems)
problemRouter.get('/:id', optionalAuth, getPastProblem)

export { problemRouter }
