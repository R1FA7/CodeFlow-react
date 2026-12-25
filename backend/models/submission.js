import { Schema, SchemaTypes, model } from 'mongoose'

const submissionSchema = new Schema({
  code: String,
  language: String,
  problem: { type: SchemaTypes.ObjectId, ref: 'Problem' },
  contest: { type: SchemaTypes.ObjectId, ref: 'Contest' },
  submittedAt: { type: Date, default: () => Date.now() },
  submittedBy: { type: SchemaTypes.ObjectId, ref: 'User' },
  // "Accepted", "Wrong answer on test case 3" and so on.
  message: String,
  // Rows written before live judging have no status and are finished.
  status: { type: String, enum: ['queued', 'running', 'done'], default: 'done' },
  testsPassed: Number,
  testsTotal: Number,
  timeMs: Number, // slowest test
  detail: String, // compiler or runtime output, for its author only
})

submissionSchema.index({ submittedBy: 1, submittedAt: -1 })
submissionSchema.index({ contest: 1, submittedAt: 1 })
submissionSchema.index({ message: 1, problem: 1, submittedBy: 1 })

const Submission = model('Submission', submissionSchema)

export default Submission
