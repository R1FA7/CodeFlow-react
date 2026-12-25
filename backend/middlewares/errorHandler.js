import { ApiError } from '../utils/ApiError.js'

export const notFound = (req, res, next) => next(new ApiError(404, 'Not found'))

const fail = (res, status, message, errors = []) =>
  res.status(status).json({ success: false, message, errors })

// eslint-disable-next-line no-unused-vars -- Express needs all four arguments
export const errorHandler = (err, req, res, next) => {
  if (err.name === 'ZodError') {
    return fail(res, 400, 'Check the highlighted fields', err.issues.map((i) => i.message))
  }
  if (err instanceof ApiError) return fail(res, err.statusCode, err.message, err.errors)

  // A malformed ObjectId in the URL is simply a page that doesn't exist.
  if (err.name === 'CastError') return fail(res, 404, 'Not found')
  if (err.code === 11000) return fail(res, 409, 'That is already taken')
  if (err.type === 'entity.too.large') return fail(res, 413, 'That is too large to send')
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'The request is not valid JSON')

  // Log the detail here and keep it out of the response.
  console.error(err)
  return fail(res, 500, 'Something went wrong on our side')
}
