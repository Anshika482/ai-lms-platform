import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import env from '../config/env.js';
import User from '../models/User.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { enrollStudentInPublishedCourses } from '../services/enrollmentService.js';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one symbol');

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    password: passwordSchema,
  })
  .strict();

export const registerInstructorSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    password: passwordSchema,
    department: z.string().trim().max(120).optional(),
    institution: z.string().trim().max(150).optional(),
    designation: z.string().trim().max(120).optional(),
    qualifications: z.string().trim().max(500).optional(),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Valid email is required'),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, 'Reset token is required'),
    password: passwordSchema,
  })
  .strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const demoLoginSchema = z
  .object({
    role: z.enum(['student', 'instructor', 'admin']),
  })
  .strict();

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const toSafeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  approvalStatus: user.approvalStatus,
  profileImage: user.profileImage,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'An account with this email already exists',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Public registration always creates a student; never accept role from client
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'student',
  });

  await enrollStudentInPublishedCourses(user._id);

  const token = signToken(user);

  return res.status(201).json({
    token,
    user: toSafeUser(user),
  });
});

export const registerInstructor = asyncHandler(async (req, res) => {
  const { name, email, password, department, institution, designation, qualifications } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'An account with this email already exists',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'instructor',
    approvalStatus: 'pending',
    department,
    institution,
    designation,
    qualifications,
  });

  return res.status(201).json({
    message: 'Instructor application submitted and pending administrator approval',
    user: toSafeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password',
    });
  }

  if (!user.isActive) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Account is inactive',
    });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password',
    });
  }

  if (user.role === 'instructor' && user.approvalStatus !== 'approved') {
    return res.status(403).json({
      error: 'Forbidden',
      message: `Instructor account is ${user.approvalStatus} and cannot sign in`,
    });
  }

  const token = signToken(user);

  return res.status(200).json({
    token,
    user: toSafeUser(user),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json({
    user: req.user,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  // Stateless JWTs cannot be invalidated server-side without a revocation list;
  // the client must discard the token.
  return res.status(200).json({
    message: 'Logged out successfully. Discard the token on the client.',
  });
});

const DEMO_EMAILS = {
  student: 'demo-student@ailms.local',
  instructor: 'demo-instructor@ailms.local',
  admin: 'demo-admin@ailms.local',
};

export const demoLogin = asyncHandler(async (req, res) => {
  const isDemoAllowed =
    env.demoModeEnabled && (env.nodeEnv !== 'production' || env.demoServiceMode);

  if (!isDemoAllowed) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Demo authentication is disabled in this environment',
    });
  }

  const { role } = req.body;
  const user = await User.findOne({ email: DEMO_EMAILS[role], role });

  if (!user || !user.isActive) {
    return res.status(404).json({
      error: 'Not Found',
      message: `Demo ${role} account is not seeded. Run the demo seed script first.`,
    });
  }

  if (user.role === 'instructor' && user.approvalStatus !== 'approved') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Demo instructor account is not approved',
    });
  }

  const token = signToken(user);

  return res.status(200).json({
    token,
    user: toSafeUser(user),
  });
});

const GENERIC_FORGOT_MESSAGE =
  'If an eligible account exists for that email, a password reset link has been sent.';

const hashResetToken = (rawToken) =>
  crypto.createHash('sha256').update(rawToken).digest('hex');

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user || !user.isActive || !['student', 'instructor'].includes(user.role)) {
    return res.status(200).json({ message: GENERIC_FORGOT_MESSAGE });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordTokenHash = hashResetToken(rawToken);
  user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  const clientBase = env.clientUrl.replace(/\/+$/, '');
  const resetUrl = `${clientBase}/reset-password?token=${encodeURIComponent(rawToken)}`;

  try {
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
  } catch (err) {
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpiresAt = undefined;
    await user.save();

    return res.status(err.statusCode || 503).json({
      error: 'Service Unavailable',
      message: 'Password reset is temporarily unavailable. Please try again later.',
    });
  }

  return res.status(200).json({ message: GENERIC_FORGOT_MESSAGE });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = hashResetToken(token);

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
    role: { $in: ['student', 'instructor'] },
    isActive: true,
  });

  if (!user) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Invalid or expired password reset token',
    });
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  return res.status(200).json({
    message: 'Password has been reset successfully. You can now sign in.',
  });
});
