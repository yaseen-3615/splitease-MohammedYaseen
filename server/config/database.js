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

  // Non-destructive index fix: ensure legacy inviteCode_1 index is sparse so new groups
  // using HMAC-SHA-256 inviteCodeDigest do not collide on null legacy inviteCode.
  try {
    const groupsCol = conn.connection.db.collection('groups');
    const indexes = await groupsCol.indexes();
    const legacyIdx = indexes.find(
      (idx) => idx.name === 'inviteCode_1' && idx.unique && !idx.sparse
    );
    if (legacyIdx) {
      await groupsCol.dropIndex('inviteCode_1');
      await groupsCol.createIndex(
        { inviteCode: 1 },
        { unique: true, sparse: true, name: 'inviteCode_1' }
      );
      console.log('Upgraded legacy groups.inviteCode_1 index to sparse unique.');
    }
  } catch {
    // Ignore if collection does not exist yet
  }

  return conn;
}
