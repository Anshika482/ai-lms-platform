import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateRequest.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  saveAnswersSchema,
  getAttempt,
  saveAnswers,
  submitAttempt,
} from '../controllers/attemptController.js';

const router = Router();

router.use(requireAuth, requireRole('student'));

router.get('/:attemptId', validateObjectId('attemptId'), getAttempt);
router.put('/:attemptId/answers', validateObjectId('attemptId'), validateRequest(saveAnswersSchema), saveAnswers);
router.post('/:attemptId/submit', validateObjectId('attemptId'), submitAttempt);

export default router;
