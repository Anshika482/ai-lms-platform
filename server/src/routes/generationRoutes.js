import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateRequest.js';
import { generateQuestionsSchema, generateQuestions } from '../controllers/generationController.js';

const router = Router();

router.post('/generate', requireAuth, requireRole('instructor'), validateRequest(generateQuestionsSchema), generateQuestions);

export default router;
