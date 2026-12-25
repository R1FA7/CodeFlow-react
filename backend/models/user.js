import bcrypt from 'bcrypt'
import { Schema, SchemaTypes, model } from 'mongoose'
import Transaction from './transaction.js'

const userSchema = new Schema(
  {
    name: String,
    email: { type: String, unique: true, sparse: true },
    username: { type: String, unique: true, sparse: true },
    password: String,
    setter: { type: Boolean, default: false },
    admin: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
    transactions: [{ type: SchemaTypes.ObjectId, ref: 'Transaction' }],
  },
  { timestamps: true }
)

userSchema.methods.rating = async function () {
  const rows = await Transaction.find({ user: this._id }).select('delta').lean()
  return rows.reduce((sum, t) => sum + (t.delta || 0), 0)
}

userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10)
})

const User = model('User', userSchema)

// Accounts made before these indexes existed may already share a name.
User.on('index', (err) => {
  if (err) console.warn('Could not build the unique indexes on users:', err.message)
})

export default User
