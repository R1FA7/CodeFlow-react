import { canHost } from '../services/users.js'
import { ApiError } from '../utils/ApiError.js'

export const verifySetter = async (req, res, next) => {
  if (!(await canHost(req.user.doc))) {
    throw new ApiError(403, 'Reach a rating of 100 to host contests')
  }
  next()
}
