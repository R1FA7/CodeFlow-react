import { randomBytes } from 'crypto'
import CodeShare from '../models/codeShare.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import { codeShareSchema } from '../validations/codeShare.validation.js'

export const storeCode = async (req, res) => {
  const snippet = codeShareSchema.parse(req.body)
  const saved = await CodeShare.create({
    ...snippet,
    shareId: randomBytes(8).toString('base64url'),
    author: req.user.id,
  })
  res.status(201).json(new ApiResponse(201, { shareId: saved.shareId }, 'Link created'))
}

export const getCode = async (req, res) => {
  const snippet = await CodeShare.findOneAndUpdate(
    { shareId: String(req.params.shareId) },
    { $inc: { views: 1 } },
    { returnDocument: 'after', timestamps: false }
  )
    .select('shareId description language code stdin author createdAt views')
    .populate('author', 'name username -_id')
  if (!snippet) throw new ApiError(404, 'That snippet no longer exists')
  res.json(new ApiResponse(200, snippet, 'Fetched snippet'))
}

export const getMySharedCodes = async (req, res) => {
  const snippets = await CodeShare.find({ author: req.user.id })
    .select('shareId description language createdAt views')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean()
  res.json(new ApiResponse(200, snippets, 'Fetched your snippets'))
}

export const deleteCode = async (req, res) => {
  const { deletedCount } = await CodeShare.deleteOne({ shareId: String(req.params.shareId), author: req.user.id })
  if (!deletedCount) throw new ApiError(404, 'That snippet no longer exists')
  res.json(new ApiResponse(200, null, 'Snippet deleted'))
}
