import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { getStudentResults, getStudentResultById } from '../controllers/resultsController.js';

const router = Router();

router.use(requireAuth, requireRole('student'));

router.get('/', getStudentResults);
router.get('/:attemptId', validateObjectId('attemptId'), getStudentResultById);

export default router;
