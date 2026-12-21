import mongoose from 'mongoose';
import env from '../src/config/env.js';
import User from '../src/models/User.js';

const run = async () => {
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
  const result = await User.updateMany(
    { role: 'instructor', approvalStatus: { $exists: false } },
    { $set: { approvalStatus: 'approved' } }
  );
  console.log(`Migration complete. Updated ${result.modifiedCount} instructor record(s).`);
  await mongoose.connection.close();
};

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
