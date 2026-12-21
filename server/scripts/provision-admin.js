import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import env from '../src/config/env.js';
import User from '../src/models/User.js';

const run = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'System Administrator').trim();

  if (!email || !password) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.');
    process.exit(1);
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });

  const existing = await User.findOne({ email });
  if (existing) {
    console.log('Admin account already exists. Skipping creation.');
    await mongoose.connection.close();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({
    name,
    email,
    passwordHash,
    role: 'admin',
    approvalStatus: 'approved',
  });

  console.log('Initial admin account provisioned successfully.');
  await mongoose.connection.close();
};

run().catch((err) => {
  console.error('Admin provisioning failed:', err.message);
  process.exit(1);
});
