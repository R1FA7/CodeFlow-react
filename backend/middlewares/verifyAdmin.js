import { ApiError } from '../utils/ApiError.js'

export const verifyAdmin = (req, res, next) => {
  if (!req.user?.admin) throw new ApiError(403, 'Only admins can do that')
  next()
}
