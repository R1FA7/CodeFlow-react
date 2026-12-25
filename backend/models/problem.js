import { Schema, SchemaTypes, model } from 'mongoose'

const problemSchema = new Schema({
  id: String, // the letter inside its contest
  title: String,
  statement: String,
  contest: { type: SchemaTypes.ObjectId, ref: 'Contest', index: true },
  testCases: [{ type: SchemaTypes.ObjectId, ref: 'TestCase' }],
  samples: Number, // how many of the first test cases are shown
  checker: String,
  tags: { type: [String], default: [] },
  timeLimitMs: { type: Number, default: 2000 },
  rating: { type: Number, default: 0 },
})

const Problem = model('Problem', problemSchema)

export default Problem
