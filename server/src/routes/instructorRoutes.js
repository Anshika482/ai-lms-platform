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
import {
  getInstructorStudents,
  getInstructorStudentDetail,
  getInstructorAttemptDetail,
} from '../controllers/instructorStudentsController.js';
import {
  getInstructorAnalytics,
  exportInstructorAnalyticsCsv,
} from '../controllers/instructorAnalyticsController.js';

const router = Router();

router.use(requireAuth, requireRole('instructor'));

router.get('/analytics', getInstructorAnalytics);
router.get('/analytics/export', exportInstructorAnalyticsCsv);

router.get('/students', getInstructorStudents);
router.get('/students/:studentId', validateObjectId('studentId'), getInstructorStudentDetail);
router.get('/attempts/:attemptId', validateObjectId('attemptId'), getInstructorAttemptDetail);
router.get('/attempts/pending-review', getPendingReviewAttempts);
router.patch(
  '/attempts/:attemptId/answers/:answerId/review',
  validateObjectId('attemptId'),
  validateObjectId('answerId'),
  validateRequest(reviewAnswerSchema),
  reviewAnswer
);

export default router;
