import mongoose, { Schema, SchemaTypes } from 'mongoose'

const transactionSchema = new Schema({
  delta: Number,
  // 2 marks a row written by the current rating code, see services/rating.js
  version: Number,
  user: { type: SchemaTypes.ObjectId, ref: 'User', index: true },
  contest: { type: SchemaTypes.ObjectId, ref: 'Contest', index: true },
})

const Transaction = mongoose.model('Transaction', transactionSchema)

export default Transaction
