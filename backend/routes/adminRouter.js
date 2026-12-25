import { Router } from 'express'
import { acceptContest, getAllContests, rejectContest, searchUsers, setSetter } from '../controllers/adminController.js'
import { verifyAdmin } from '../middlewares/verifyAdmin.js'
import { verifyJWT } from '../middlewares/verifyJWT.js'

const adminRouter = Router()

adminRouter.use(verifyJWT, verifyAdmin)
adminRouter.get('/', getAllContests)
adminRouter.get('/users', searchUsers)
adminRouter.patch('/users/:id', setSetter)
adminRouter.post('/:id', acceptContest)
adminRouter.delete('/:id', rejectContest)

export { adminRouter }
