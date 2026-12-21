import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import courseRoutes from './courseRoutes.js';
import materialRoutes from './materialRoutes.js';
import quizRoutes from './quizRoutes.js';
import generationRoutes from './generationRoutes.js';
import questionRoutes from './questionRoutes.js';
import attemptRoutes from './attemptRoutes.js';
import resultsRoutes from './resultsRoutes.js';
import instructorRoutes from './instructorRoutes.js';
import progressRoutes from './progressRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);
router.use('/materials', materialRoutes);
router.use('/quizzes', quizRoutes);
router.use('/generation', generationRoutes);
router.use('/questions', questionRoutes);
router.use('/attempts', attemptRoutes);
router.use('/results', resultsRoutes);
router.use('/instructor', instructorRoutes);
router.use('/progress', progressRoutes);
router.use('/admin', adminRoutes);

export default router;
