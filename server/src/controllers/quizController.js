import mongoose from 'mongoose';
import { z } from 'zod';
import Course from '../models/Course.js';
import Question from '../models/Question.js';
import Quiz from '../models/Quiz.js';
import Attempt from '../models/Attempt.js';
import Enrollment from '../models/Enrollment.js';
import asyncHandler from '../middleware/asyncHandler.js';

const objectIdString = z
  .string()
  .refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid ObjectId');

const normalizeCustomQuizId = (value) =>
  String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();

const customQuizIdSchema = z
  .string()
  .transform(normalizeCustomQuizId)
  .refine((val) => {
    if (!val) return false;
    const words = val.split(' ').filter(Boolean);
    return words.length >= 4 && words.length <= 5;
  }, 'Custom Quiz ID must contain 4 to 5 words');

export const createQuizSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
    customQuizId: customQuizIdSchema,
    description: z.string().trim().max(2000).optional(),
    instructions: z.string().trim().max(5000).optional(),
    courseId: objectIdString,
    questionIds: z.array(objectIdString).min(1, 'At least one question is required'),
    durationMinutes: z.number().int().min(1, 'Duration must be at least 1 minute').max(600),
    totalMarks: z.number().min(1, 'Total marks must be at least 1'),
    passingMarks: z.number().min(0, 'Passing marks cannot be negative').default(0),
    startAt: z.coerce.date().optional(),
    endAt: z.coerce.date().optional(),
    maxAttempts: z.number().int().min(1).max(20).default(1),
    shuffleQuestions: z.boolean().default(false),
    shuffleOptions: z.boolean().default(false),
  })
  .strict();

export const updateQuizSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    instructions: z.string().trim().max(5000).optional(),
    questionIds: z.array(objectIdString).min(1).optional(),
    durationMinutes: z.number().int().min(1).max(600).optional(),
    totalMarks: z.number().min(1).optional(),
    passingMarks: z.number().min(0).optional(),
    startAt: z.coerce.date().optional(),
    endAt: z.coerce.date().optional(),
    maxAttempts: z.number().int().min(1).max(20).optional(),
    shuffleQuestions: z.boolean().optional(),
    shuffleOptions: z.boolean().optional(),
  })
  .strict();

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  courseId: objectIdString.optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
});

const validateDatesAndMarks = ({ totalMarks, passingMarks, startAt, endAt }) => {
  if (passingMarks > totalMarks) {
    return 'Passing marks cannot exceed total marks';
  }
  if (startAt && endAt && new Date(endAt) <= new Date(startAt)) {
    return 'endAt must be after startAt';
  }
  return null;
};

const validateQuestionsForQuiz = async (courseId, questionIds) => {
  const uniqueIds = new Set(questionIds);
  if (uniqueIds.size !== questionIds.length) {
    return { valid: false, message: 'Duplicate question IDs are not allowed' };
  }

  const questions = await Question.find({ _id: { $in: questionIds } }).select(
    'course validationStatus approvalStatus'
  );

  if (questions.length !== questionIds.length) {
    return { valid: false, message: 'One or more selected questions do not exist' };
  }

  for (const q of questions) {
    if (q.course.toString() !== courseId.toString()) {
      return { valid: false, message: 'All questions must belong to the same course' };
    }
    if (q.validationStatus !== 'supported' || q.approvalStatus !== 'approved') {
      return {
        valid: false,
        message: 'Only validated and approved questions can be added to a quiz',
      };
    }
  }

  return { valid: true };
};

const toQuizDTO = (quiz) => ({
  id: quiz._id.toString(),
  course: quiz.course,
  title: quiz.title,
  description: quiz.description,
  instructions: quiz.instructions,
  questions: Array.isArray(quiz.questions)
    ? quiz.questions.map((q) =>
        q && q.questionText
          ? {
              id: q._id.toString(),
              questionText: q.questionText,
              questionType: q.questionType,
              difficulty: q.difficulty,
              options: q.options,
            }
          : q
      )
    : [],
  durationMinutes: quiz.durationMinutes,
  totalMarks: quiz.totalMarks,
  passingMarks: quiz.passingMarks,
  startAt: quiz.startAt,
  endAt: quiz.endAt,
  maxAttempts: quiz.maxAttempts,
  shuffleQuestions: quiz.shuffleQuestions,
  shuffleOptions: quiz.shuffleOptions,
  customQuizId: quiz.customQuizId || null,
  status: quiz.status,
  createdBy: quiz.createdBy,
  createdAt: quiz.createdAt,
  updatedAt: quiz.updatedAt,
});

export const createQuiz = asyncHandler(async (req, res) => {
  const { courseId, questionIds, ...rest } = req.body;

  const course = await Course.findById(courseId);
  if (!course) {
    return res.status(404).json({ error: 'Not Found', message: 'Course not found' });
  }
  if (course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to create quizzes for this course',
    });
  }

  const ruleError = validateDatesAndMarks(rest);
  if (ruleError) {
    return res.status(400).json({ error: 'Validation Error', message: ruleError });
  }

  const qCheck = await validateQuestionsForQuiz(courseId, questionIds);
  if (!qCheck.valid) {
    return res.status(400).json({ error: 'Validation Error', message: qCheck.message });
  }

  try {
    const quiz = await Quiz.create({
      ...rest,
      course: courseId,
      questions: questionIds,
      status: 'draft',
      createdBy: req.user.id,
    });

    return res.status(201).json({ quiz: toQuizDTO(quiz) });
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.customQuizId) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'A quiz with this Custom Quiz ID already exists. Please choose a unique 4–5 word ID.',
      });
    }
    throw err;
  }
});

export const getInstructorQuizzes = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation Error',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  const { page, limit, courseId, status } = parsed.data;
  const ownedCourses = await Course.find({ instructor: req.user.id }).select('_id').lean();
  const ownedCourseIds = ownedCourses.map((c) => c._id.toString());

  if (courseId && !ownedCourseIds.includes(courseId)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to view quizzes for this course',
    });
  }

  const filter = { course: courseId ? courseId : { $in: ownedCourseIds } };
  if (status) filter.status = status;

  const [quizzes, total] = await Promise.all([
    Quiz.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Quiz.countDocuments(filter),
  ]);

  return res.status(200).json({
    quizzes: quizzes.map(toQuizDTO),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getQuizById = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate(
    'questions',
    'questionText questionType difficulty options'
  );
  if (!quiz) {
    return res.status(404).json({ error: 'Not Found', message: 'Quiz not found' });
  }

  const course = await Course.findById(quiz.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to view this quiz',
    });
  }

  return res.status(200).json({ quiz: toQuizDTO(quiz) });
});

export const updateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    return res.status(404).json({ error: 'Not Found', message: 'Quiz not found' });
  }

  const course = await Course.findById(quiz.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to update this quiz',
    });
  }

  if (quiz.status === 'archived') {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Archived quizzes cannot be edited',
    });
  }

  const hasAttempts = await Attempt.exists({ quiz: quiz._id });
  const lockedFields = [
    'questionIds',
    'totalMarks',
    'passingMarks',
    'durationMinutes',
    'startAt',
    'endAt',
    'shuffleQuestions',
    'shuffleOptions',
    'maxAttempts',
  ];
  if (hasAttempts && lockedFields.some((f) => req.body[f] !== undefined)) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Cannot modify quiz questions, marks, timing, or attempt settings once attempts exist',
    });
  }

  const merged = {
    totalMarks: req.body.totalMarks ?? quiz.totalMarks,
    passingMarks: req.body.passingMarks ?? quiz.passingMarks,
    startAt: req.body.startAt ?? quiz.startAt,
    endAt: req.body.endAt ?? quiz.endAt,
  };
  const ruleError = validateDatesAndMarks(merged);
  if (ruleError) {
    return res.status(400).json({ error: 'Validation Error', message: ruleError });
  }

  if (req.body.questionIds) {
    const qCheck = await validateQuestionsForQuiz(quiz.course, req.body.questionIds);
    if (!qCheck.valid) {
      return res.status(400).json({ error: 'Validation Error', message: qCheck.message });
    }
    quiz.questions = req.body.questionIds;
  }

  const { questionIds: _qIds, ...updates } = req.body;
  Object.assign(quiz, updates);
  await quiz.save();

  return res.status(200).json({ quiz: toQuizDTO(quiz) });
});

export const publishQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    return res.status(404).json({ error: 'Not Found', message: 'Quiz not found' });
  }

  const course = await Course.findById(quiz.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to publish this quiz',
    });
  }

  if (quiz.status === 'archived') {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Archived quizzes cannot be published',
    });
  }

  if (!quiz.questions || quiz.questions.length === 0 || !quiz.totalMarks || quiz.totalMarks <= 0) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Quiz must have at least one question and valid total marks before publishing',
    });
  }

  const qCheck = await validateQuestionsForQuiz(
    quiz.course,
    quiz.questions.map((id) => id.toString())
  );
  if (!qCheck.valid) {
    return res.status(400).json({ error: 'Validation Error', message: qCheck.message });
  }

  const ruleError = validateDatesAndMarks(quiz);
  if (ruleError) {
    return res.status(400).json({ error: 'Validation Error', message: ruleError });
  }

  quiz.status = 'published';
  await quiz.save();

  return res.status(200).json({ quiz: toQuizDTO(quiz) });
});

export const unpublishQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    return res.status(404).json({ error: 'Not Found', message: 'Quiz not found' });
  }

  const course = await Course.findById(quiz.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to unpublish this quiz',
    });
  }

  if (quiz.status === 'archived') {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Archived quizzes cannot be unpublished',
    });
  }

  quiz.status = 'draft';
  await quiz.save();

  return res.status(200).json({ quiz: toQuizDTO(quiz) });
});

export const archiveQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    return res.status(404).json({ error: 'Not Found', message: 'Quiz not found' });
  }

  const course = await Course.findById(quiz.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to archive this quiz',
    });
  }

  quiz.status = 'archived';
  await quiz.save();

  return res.status(200).json({ quiz: toQuizDTO(quiz) });
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    return res.status(404).json({ error: 'Not Found', message: 'Quiz not found' });
  }

  const course = await Course.findById(quiz.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to delete this quiz',
    });
  }

  const hasAttempts = await Attempt.exists({ quiz: quiz._id });
  if (hasAttempts) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Cannot delete a quiz with existing attempts; archive it instead',
    });
  }

  await quiz.deleteOne();

  return res.status(200).json({ message: 'Quiz deleted successfully' });
});

export const getStudentQuizzes = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({
    student: req.user.id,
    status: 'active',
  }).select('course');

  const enrolledCourseIds = enrollments.map((e) => e.course);
  if (enrolledCourseIds.length === 0) {
    return res.status(200).json({ quizzes: [] });
  }

  const quizzes = await Quiz.find({
    course: { $in: enrolledCourseIds },
    status: 'published',
  })
    .populate('course', 'title')
    .sort({ createdAt: -1 });

  const quizIds = quizzes.map((q) => q._id);
  const attempts = await Attempt.find({
    studentId: req.user.id,
    quizId: { $in: quizIds },
  }).select('quizId status');

  const attemptCountByQuiz = new Map();
  for (const a of attempts) {
    const key = a.quizId.toString();
    attemptCountByQuiz.set(key, (attemptCountByQuiz.get(key) || 0) + 1);
  }

  const now = new Date();
  const formatted = quizzes.map((q) => {
    const qId = q._id.toString();
    const attemptsUsed = attemptCountByQuiz.get(qId) || 0;
    let availabilityStatus = 'available';
    if (q.startAt && now < new Date(q.startAt)) {
      availabilityStatus = 'upcoming';
    } else if (q.endAt && now > new Date(q.endAt)) {
      availabilityStatus = 'expired';
    } else if (q.maxAttempts && attemptsUsed >= q.maxAttempts) {
      availabilityStatus = 'completed';
    }

    return {
      id: qId,
      customQuizId: q.customQuizId || null,
      title: q.title,
      description: q.description || '',
      course: q.course
        ? { id: q.course._id?.toString?.() || q.course.toString(), title: q.course.title || '' }
        : null,
      durationMinutes: q.durationMinutes,
      totalMarks: q.totalMarks,
      passingMarks: q.passingMarks,
      maxAttempts: q.maxAttempts,
      attemptsUsed,
      startAt: q.startAt || null,
      endAt: q.endAt || null,
      availabilityStatus,
    };
  });

  return res.status(200).json({ quizzes: formatted });
});
