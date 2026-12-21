import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateRequest.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  reviewAnswerSchema,
  getPendingReviewAttempts,
  reviewAnswer,
} from '../controllers/instructorReviewController.js';

const router = Router();

router.use(requireAuth, requireRole('instructor'));

router.get('/attempts/pending-review', getPendingReviewAttempts);
router.patch(
  '/attempts/:attemptId/answers/:answerId/review',
  validateObjectId('attemptId'),
  validateObjectId('answerId'),
  validateRequest(reviewAnswerSchema),
  reviewAnswer
);

export default router;
