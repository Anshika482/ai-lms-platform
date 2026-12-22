import { z } from 'zod';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Material from '../models/Material.js';
import Quiz from '../models/Quiz.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { enrollEligibleStudentsInCourse } from '../services/enrollmentService.js';

export const createCourseSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
    description: z.string().trim().max(2000).optional(),
    thumbnail: z.string().trim().optional(),
    category: z.string().trim().max(100).optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  })
  .strict();

export const updateCourseSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    thumbnail: z.string().trim().optional(),
    category: z.string().trim().max(100).optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  })
  .strict();

export const publishCourseSchema = z
  .object({
    status: z.enum(['draft', 'published']),
  })
  .strict();

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
});

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create({
    ...req.body,
    instructor: req.user.id,
    status: 'draft',
  });

  return res.status(201).json({ course });
});

export const getInstructorCourses = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation Error',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  const { page, limit } = parsed.data;
  const filter = { instructor: req.user.id };

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Course.countDocuments(filter),
  ]);

  return res.status(200).json({
    courses,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getPublishedCourses = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation Error',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  const { page, limit, search, category, difficulty } = parsed.data;
  const filter = { status: 'published' };

  if (category) {
    filter.category = category;
  }
  if (difficulty) {
    filter.difficulty = difficulty;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate('instructor', 'name profileImage')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Course.countDocuments(filter),
  ]);

  return res.status(200).json({
    courses,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).populate('instructor', 'name profileImage');

  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  const isOwner =
    req.user.role === 'instructor' && course.instructor?._id?.toString() === req.user.id;

  if (course.status !== 'published' && !isOwner) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  return res.status(200).json({ course });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  if (course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to update this course',
    });
  }

  Object.assign(course, req.body);
  await course.save();

  return res.status(200).json({ course });
});

export const publishCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  if (course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to publish this course',
    });
  }

  if (req.body.status === 'published' && (!course.title || !course.description)) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Course must have a title and description before publishing',
    });
  }

  course.status = req.body.status;
  await course.save();

  if (course.status === 'published') {
    await enrollEligibleStudentsInCourse(course._id);
  }

  return res.status(200).json({ course });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  if (course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to delete this course',
    });
  }

  const [hasEnrollments, hasMaterials, hasQuizzes] = await Promise.all([
    Enrollment.exists({ course: course._id }),
    Material.exists({ course: course._id }),
    Quiz.exists({ course: course._id }),
  ]);

  if (hasEnrollments || hasMaterials || hasQuizzes) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Cannot delete course with existing enrollments, materials, or quizzes',
    });
  }

  await course.deleteOne();

  return res.status(200).json({
    message: 'Course deleted successfully',
  });
});
