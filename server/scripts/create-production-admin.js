import readline from 'node:readline';
import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';

dotenv.config();

export const validateAdminPassword = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must contain at least one symbol.';
  }
  return null;
};

export const provisionAdmin = async ({
  envVars = process.env,
  name = 'Learnova Admin',
  email,
  password,
  userModel = User,
  connectFn = (uri) => mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }),
  disconnectFn = () => mongoose.disconnect(),
}) => {
  if (envVars.DEMO_SERVICE === 'true' || envVars.DEMO_MODE_ENABLED === 'true') {
    throw new Error('Refusing to create production admin when DEMO_SERVICE or DEMO_MODE_ENABLED is true.');
  }

  const productionUri = (envVars.MONGODB_URI || '').trim();
  if (!productionUri) {
    throw new Error('MONGODB_URI is required to provision a production admin.');
  }

  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('A valid admin email address is required.');
  }

  const policyError = validateAdminPassword(password);
  if (policyError) {
    throw new Error(policyError);
  }

  await connectFn(productionUri);
  try {
    const existing = await userModel.findOne({ email: normalizedEmail });
    if (existing) {
      throw new Error(`An account with email ${normalizedEmail} already exists.`);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await userModel.create({
      name: (name || 'Learnova Admin').trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
      approvalStatus: 'approved',
      isActive: true,
    });

    return { id: admin._id?.toString?.() || admin.id, email: admin.email, role: admin.role };
  } finally {
    await disconnectFn();
  }
};

const promptLine = (rl, question) =>
  new Promise((resolve) => rl.question(question, (answer) => resolve(answer)));

const promptHidden = (question) =>
  new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(question);

    if (!stdin.isTTY) {
      const rl = readline.createInterface({ input: stdin, output: stdout, terminal: false });
      rl.once('line', (line) => {
        rl.close();
        resolve(line);
      });
      return;
    }

    let value = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const onData = (char) => {
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        stdout.write('\n');
        resolve(value);
      } else if (char === '\u0003') {
        stdin.setRawMode(false);
        process.exit(1);
      } else if (char === '\u007f' || char === '\b') {
        if (value.length > 0) value = value.slice(0, -1);
      } else {
        value += char;
      }
    };

    stdin.on('data', onData);
  });

const runCli = async () => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const nameInput = await promptLine(rl, 'Admin Name (default: Learnova Admin): ');
    const emailInput = await promptLine(rl, 'Admin Email: ');
    rl.close();
    const passwordInput = await promptHidden('Admin Password: ');

    const created = await provisionAdmin({
      name: nameInput.trim() || 'Learnova Admin',
      email: emailInput,
      password: passwordInput,
    });

    console.log(`Production admin created successfully: ${created.email}`);
  } catch (err) {
    rl.close();
    console.error(`Failed to create production admin: ${err.message}`);
    process.exit(1);
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
