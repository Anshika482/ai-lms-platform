import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { getStudentProgress } from '../controllers/progressController.js';

const router = Router();

router.get('/', requireAuth, requireRole('student'), getStudentProgress);

export default router;
