import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateRequest.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  createQuizSchema,
  updateQuizSchema,
  createQuiz,
  getInstructorQuizzes,
  getStudentQuizzes,
  getQuizById,
  updateQuiz,
  publishQuiz,
  unpublishQuiz,
  archiveQuiz,
  deleteQuiz,
} from '../controllers/quizController.js';
import { startAttempt } from '../controllers/attemptController.js';
import { getQuizHistory } from '../controllers/resultsController.js';

const router = Router();

router.get('/student', requireAuth, requireRole('student'), getStudentQuizzes);
router.post('/:quizId/attempts', requireAuth, requireRole('student'), validateObjectId('quizId'), startAttempt);
router.get('/:quizId/history', requireAuth, validateObjectId('quizId'), getQuizHistory);

router.use(requireAuth, requireRole('instructor'));

router.post('/', validateRequest(createQuizSchema), createQuiz);
router.get('/instructor', getInstructorQuizzes);
router.get('/:id', validateObjectId('id'), getQuizById);
router.patch('/:id', validateObjectId('id'), validateRequest(updateQuizSchema), updateQuiz);
router.patch('/:id/publish', validateObjectId('id'), publishQuiz);
router.patch('/:id/unpublish', validateObjectId('id'), unpublishQuiz);
router.patch('/:id/archive', validateObjectId('id'), archiveQuiz);
router.delete('/:id', validateObjectId('id'), deleteQuiz);

export default router;
