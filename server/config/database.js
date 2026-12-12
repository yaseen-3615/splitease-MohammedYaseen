import mongoose from 'mongoose';

export async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error(
      'MONGO_URI is not set. Add MONGO_URI to server/.env and restart the server.'
    );
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB Atlas connected: ${conn.connection.host}`);
  return conn;
}
