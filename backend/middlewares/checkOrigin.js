import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

// The login cookie is SameSite=None in production, so a browser would attach it
// to a request from any site. Refuse writes that come from an unknown one.
export const checkOrigin = (req, res, next) => {
  const { origin } = req.headers
  if (SAFE.has(req.method) || !origin) return next()
  if (env.frontendUrls.includes(origin)) return next()
  next(new ApiError(403, 'This site is not allowed to make that request'))
}
