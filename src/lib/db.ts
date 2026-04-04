import mongoose from 'mongoose';

let isConnected = 0;

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (isConnected) {
    return mongoose;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('Missing MONGODB_URI environment variable');
  }

  const db = await mongoose.connect(mongoUri, {
    dbName: process.env.MONGODB_DB || undefined,
  });

  isConnected = db.connections[0]?.readyState ?? 1;
  return db;
}


