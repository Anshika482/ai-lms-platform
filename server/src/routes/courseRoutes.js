import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateRequest.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  createCourseSchema,
  updateCourseSchema,
  publishCourseSchema,
  createCourse,
  getInstructorCourses,
  getPublishedCourses,
  getCourseById,
  updateCourse,
  publishCourse,
  deleteCourse,
} from '../controllers/courseController.js';

const router = Router();

router.post('/', requireAuth, requireRole('instructor'), validateRequest(createCourseSchema), createCourse);
router.get('/instructor', requireAuth, requireRole('instructor'), getInstructorCourses);
router.get('/', requireAuth, getPublishedCourses);
router.get('/:id', requireAuth, validateObjectId('id'), getCourseById);
router.patch('/:id', requireAuth, requireRole('instructor'), validateObjectId('id'), validateRequest(updateCourseSchema), updateCourse);
router.patch('/:id/publish', requireAuth, requireRole('instructor'), validateObjectId('id'), validateRequest(publishCourseSchema), publishCourse);
router.delete('/:id', requireAuth, requireRole('instructor'), validateObjectId('id'), deleteCourse);

export default router;
