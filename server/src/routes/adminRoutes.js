import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateRequest.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  reasonSchema,
  getPendingInstructors,
  listInstructors,
  approveInstructor,
  rejectInstructor,
  suspendInstructor,
} from '../controllers/adminController.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/instructors/pending', getPendingInstructors);
router.get('/instructors', listInstructors);
router.patch('/instructors/:id/approve', validateObjectId('id'), approveInstructor);
router.patch('/instructors/:id/reject', validateObjectId('id'), validateRequest(reasonSchema), rejectInstructor);
router.patch('/instructors/:id/suspend', validateObjectId('id'), validateRequest(reasonSchema), suspendInstructor);

export default router;
