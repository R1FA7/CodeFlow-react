import mongoose from 'mongoose'

const connectDB = async (uri) => {
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 })
  console.log('Database connected')
}

export default connectDB
