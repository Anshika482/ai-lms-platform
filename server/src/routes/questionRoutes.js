import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateRequest.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  createQuestionSchema,
  updateQuestionSchema,
  createQuestion,
  listQuestions,
  getQuestionById,
  approveQuestion,
  rejectQuestion,
  updateQuestion,
  deleteQuestion,
} from '../controllers/questionController.js';

const router = Router();

router.use(requireAuth, requireRole('instructor'));

router.post('/', validateRequest(createQuestionSchema), createQuestion);
router.get('/', listQuestions);
router.get('/:id', validateObjectId('id'), getQuestionById);
router.patch('/:id/approve', validateObjectId('id'), approveQuestion);
router.patch('/:id/reject', validateObjectId('id'), rejectQuestion);
router.patch('/:id', validateObjectId('id'), validateRequest(updateQuestionSchema), updateQuestion);
router.delete('/:id', validateObjectId('id'), deleteQuestion);

export default router;
