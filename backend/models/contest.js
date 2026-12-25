import { Schema, SchemaTypes, model } from 'mongoose'

export const LEVELS = ['Beginner', 'Intermediate', 'Expert']

const contestSchema = new Schema(
  {
    level: { type: String, enum: LEVELS },
    round: Number,
    setter: { type: SchemaTypes.ObjectId, ref: 'User', index: true },
    problems: [{ type: SchemaTypes.ObjectId, ref: 'Problem' }],
    contestDate: Date,
    // What the setter asked for. An admin decides contestDate.
    proposedDate: Date,
    duration: Number, // milliseconds
    published: { type: Boolean, default: false },
    rated: { type: Boolean, default: false },
  },
  { timestamps: true }
)

contestSchema.index({ published: 1, contestDate: -1 })

const Contest = model('Contest', contestSchema)

export default Contest
