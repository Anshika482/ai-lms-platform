import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { uploadSingleFile } from '../middleware/uploadMiddleware.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  uploadMaterial,
  getCourseMaterials,
  getMaterialById,
  deleteMaterial,
  processMaterial,
  getProcessingStatus,
} from '../controllers/materialController.js';

const router = Router();

router.post('/upload', requireAuth, requireRole('instructor'), uploadSingleFile, uploadMaterial);
router.post('/:id/process', requireAuth, requireRole('instructor'), validateObjectId('id'), processMaterial);
router.get('/:id/processing-status', requireAuth, validateObjectId('id'), getProcessingStatus);
router.get('/course/:courseId', requireAuth, validateObjectId('courseId'), getCourseMaterials);
router.get('/:id', requireAuth, validateObjectId('id'), getMaterialById);
router.delete('/:id', requireAuth, requireRole('instructor'), validateObjectId('id'), deleteMaterial);

export default router;
