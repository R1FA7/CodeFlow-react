import { Router } from 'express'
import {
  createContest, getContest, getCurrentContest, getMyContests, getPastContests, getStandings, getUpcomingContests,
} from '../controllers/contestController.js'
import { optionalAuth, verifyJWT } from '../middlewares/verifyJWT.js'
import { verifySetter } from '../middlewares/verifySetter.js'

const contestRouter = Router()

contestRouter.get('/pastContests', getPastContests)
contestRouter.get('/currentContest', getCurrentContest)
contestRouter.get('/upcomingContests', getUpcomingContests)
contestRouter.get('/mine', verifyJWT, getMyContests)
contestRouter.get('/:id', optionalAuth, getContest)
contestRouter.get('/:id/standings', getStandings)
contestRouter.post('/', verifyJWT, verifySetter, createContest)

export { contestRouter }
