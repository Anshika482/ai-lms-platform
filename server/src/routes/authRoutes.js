import { Router } from 'express';
import validateRequest from '../middleware/validateRequest.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import {
  registerSchema,
  registerInstructorSchema,
  loginSchema,
  demoLoginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  register,
  registerInstructor,
  login,
  demoLogin,
  forgotPassword,
  resetPassword,
  getMe,
  logout,
} from '../controllers/authController.js';

const router = Router();

const demoRateBuckets = new Map();
const DEMO_RATE_WINDOW_MS = 15 * 60 * 1000;
const DEMO_RATE_MAX = 30;

const demoRateLimiter = (req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = demoRateBuckets.get(ip);

  if (!entry || now > entry.resetAt) {
    demoRateBuckets.set(ip, { count: 1, resetAt: now + DEMO_RATE_WINDOW_MS });
    return next();
  }

  if (entry.count >= DEMO_RATE_MAX) {
    return res.status(429).json({
      error: 'Too Many Requests',
      message: 'Too many demo login attempts. Please try again later.',
    });
  }

  entry.count += 1;
  return next();
};

router.post('/register', validateRequest(registerSchema), register);
router.post('/register-instructor', validateRequest(registerInstructorSchema), registerInstructor);
router.post('/login', validateRequest(loginSchema), login);
router.post('/demo-login', demoRateLimiter, validateRequest(demoLoginSchema), demoLogin);
router.post('/forgot-password', demoRateLimiter, validateRequest(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', demoRateLimiter, validateRequest(resetPasswordSchema), resetPassword);
router.get('/me', requireAuth, getMe);
router.post('/logout', requireAuth, logout);

// Example instructor-protected route to verify RBAC enforcement
router.get('/instructor-check', requireAuth, requireRole('instructor'), (req, res) => {
  res.status(200).json({
    message: 'Instructor access verified',
    user: req.user,
  });
});

export default router;
