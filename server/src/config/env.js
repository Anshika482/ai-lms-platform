import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

const resolveJwtSecret = () => {
  const existing = (process.env.JWT_SECRET || '').trim();
  if (existing && existing !== 'replace_with_a_strong_random_secret') {
    return existing;
  }

  if (nodeEnv === 'production') {
    throw new Error(
      'JWT_SECRET environment variable is required in production. Configure it in your Render Environment settings.'
    );
  }

  const generated = crypto.randomBytes(64).toString('hex');
  const envPath = path.resolve(process.cwd(), '.env');

  try {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      if (/^JWT_SECRET=/m.test(content)) {
        const updated = content.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${generated}`);
        fs.writeFileSync(envPath, updated, 'utf8');
      } else {
        const prefix = content.endsWith('\n') || content.length === 0 ? '' : '\n';
        fs.writeFileSync(envPath, `${content}${prefix}JWT_SECRET=${generated}\n`, 'utf8');
      }
    } else {
      fs.writeFileSync(envPath, `JWT_SECRET=${generated}\n`, 'utf8');
    }
    process.env.JWT_SECRET = generated;
  } catch (err) {
    throw new Error(`Failed to persist generated JWT_SECRET to .env: ${err.message}`);
  }

  return generated;
};

const demoServiceMode = process.env.DEMO_SERVICE === 'true';
const demoModeEnabled = process.env.DEMO_MODE_ENABLED === 'true';
const productionMongoUri = (process.env.PRODUCTION_MONGODB_URI || process.env.MONGODB_URI || '').trim();
const demoMongoUri = (process.env.DEMO_MONGODB_URI || '').trim();

if (demoServiceMode) {
  if (!demoModeEnabled) {
    throw new Error('DEMO_SERVICE=true requires DEMO_MODE_ENABLED=true.');
  }
  if (!demoMongoUri) {
    throw new Error('DEMO_SERVICE=true requires DEMO_MONGODB_URI to be configured.');
  }
  if (productionMongoUri && demoMongoUri === productionMongoUri) {
    throw new Error('DEMO_MONGODB_URI must not match the production MongoDB URI.');
  }
}

const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: demoServiceMode
    ? demoMongoUri
    : process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_lms',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  nodeEnv,
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  uploadDir: path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads')),
  maxFileSizeBytes: (Number(process.env.MAX_FILE_SIZE_MB) || 20) * 1024 * 1024,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  demoModeEnabled,
  demoServiceMode,
  smtpHost: (process.env.SMTP_HOST || '').trim(),
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: (process.env.EMAIL_FROM || '').trim() || 'no-reply@learnova.local',
};

export default env;
