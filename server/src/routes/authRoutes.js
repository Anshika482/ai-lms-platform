import { Router } from 'express';
import validateRequest from '../middleware/validateRequest.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import {
  registerSchema,
  registerInstructorSchema,
  loginSchema,
  demoLoginSchema,
  register,
  registerInstructor,
  login,
  demoLogin,
  getMe,
  logout,
} from '../controllers/authController.js';

const router = Router();

router.post('/register', validateRequest(registerSchema), register);
router.post('/register-instructor', validateRequest(registerInstructorSchema), registerInstructor);
router.post('/login', validateRequest(loginSchema), login);
router.post('/demo-login', validateRequest(demoLoginSchema), demoLogin);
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
