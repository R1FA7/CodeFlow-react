import { Router } from 'express'
import { deleteCode, getCode, getMySharedCodes, storeCode } from '../controllers/codeShareController.js'
import { submitLimiter } from '../middlewares/rateLimit.js'
import { verifyJWT } from '../middlewares/verifyJWT.js'

const codeShareRouter = Router()

codeShareRouter.post('/', verifyJWT, submitLimiter, storeCode)
codeShareRouter.get('/mine', verifyJWT, getMySharedCodes)
codeShareRouter.get('/:shareId', getCode)
codeShareRouter.delete('/:shareId', verifyJWT, deleteCode)

export { codeShareRouter }
