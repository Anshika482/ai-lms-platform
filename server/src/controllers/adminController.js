import { z } from 'zod';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import asyncHandler from '../middleware/asyncHandler.js';

export const reasonSchema = z
  .object({
    reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(500),
  })
  .strict();

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
});

const toInstructorDTO = (u) => ({
  id: u._id.toString(),
  name: u.name,
  email: u.email,
  role: u.role,
  approvalStatus: u.approvalStatus,
  department: u.department,
  institution: u.institution,
  designation: u.designation,
  qualifications: u.qualifications,
  rejectionReason: u.rejectionReason,
  reviewedBy: u.reviewedBy,
  reviewedAt: u.reviewedAt,
  isActive: u.isActive,
  createdAt: u.createdAt,
});

export const getPendingInstructors = asyncHandler(async (req, res) => {
  const instructors = await User.find({ role: 'instructor', approvalStatus: 'pending' }).sort({
    createdAt: 1,
  });

  return res.status(200).json({
    instructors: instructors.map(toInstructorDTO),
  });
});

export const listInstructors = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation Error', message: 'Invalid query parameters' });
  }

  const { page, limit, status } = parsed.data;
  const filter = { role: 'instructor' };
  if (status) filter.approvalStatus = status;

  const [instructors, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return res.status(200).json({
    instructors: instructors.map(toInstructorDTO),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const approveInstructor = asyncHandler(async (req, res) => {
  const existing = await User.findById(req.params.id);
  if (!existing || existing.role !== 'instructor') {
    return res.status(404).json({ error: 'Not Found', message: 'Instructor not found' });
  }

  const updated = await User.findOneAndUpdate(
    {
      _id: req.params.id,
      role: 'instructor',
      approvalStatus: { $in: ['pending', 'rejected', 'suspended'] },
    },
    {
      $set: {
        approvalStatus: 'approved',
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
      },
      $unset: { rejectionReason: 1 },
    },
    { new: true }
  );

  if (!updated) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Instructor is already approved or status changed concurrently',
    });
  }

  await AuditLog.create({
    actor: req.user.id,
    action: 'INSTRUCTOR_APPROVED',
    resourceType: 'User',
    resourceId: updated._id,
    oldValue: { approvalStatus: existing.approvalStatus },
    newValue: { approvalStatus: 'approved' },
  });

  return res.status(200).json({ instructor: toInstructorDTO(updated) });
});

export const rejectInstructor = asyncHandler(async (req, res) => {
  const existing = await User.findById(req.params.id);
  if (!existing || existing.role !== 'instructor') {
    return res.status(404).json({ error: 'Not Found', message: 'Instructor not found' });
  }

  const updated = await User.findOneAndUpdate(
    {
      _id: req.params.id,
      role: 'instructor',
      approvalStatus: 'pending',
    },
    {
      $set: {
        approvalStatus: 'rejected',
        rejectionReason: req.body.reason,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!updated) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Only pending instructor applications can be rejected',
    });
  }

  await AuditLog.create({
    actor: req.user.id,
    action: 'INSTRUCTOR_REJECTED',
    resourceType: 'User',
    resourceId: updated._id,
    oldValue: { approvalStatus: existing.approvalStatus },
    newValue: { approvalStatus: 'rejected' },
    reason: req.body.reason,
  });

  return res.status(200).json({ instructor: toInstructorDTO(updated) });
});

export const suspendInstructor = asyncHandler(async (req, res) => {
  const existing = await User.findById(req.params.id);
  if (!existing || existing.role !== 'instructor') {
    return res.status(404).json({ error: 'Not Found', message: 'Instructor not found' });
  }

  const updated = await User.findOneAndUpdate(
    {
      _id: req.params.id,
      role: 'instructor',
      approvalStatus: 'approved',
    },
    {
      $set: {
        approvalStatus: 'suspended',
        rejectionReason: req.body.reason,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!updated) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Only approved instructors can be suspended',
    });
  }

  await AuditLog.create({
    actor: req.user.id,
    action: 'INSTRUCTOR_SUSPENDED',
    resourceType: 'User',
    resourceId: updated._id,
    oldValue: { approvalStatus: existing.approvalStatus },
    newValue: { approvalStatus: 'suspended' },
    reason: req.body.reason,
  });

  return res.status(200).json({ instructor: toInstructorDTO(updated) });
});
