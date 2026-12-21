import mongoose from 'mongoose';
import { z } from 'zod';
import Course from '../models/Course.js';
import Question from '../models/Question.js';
import Quiz from '../models/Quiz.js';
import Answer from '../models/Answer.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  validateQuestionContent,
  verifyQuestionSource,
  checkDuplicateQuestion,
  validateQuestionForApproval,
} from '../services/validatorService.js';

export const createQuestionSchema = z
  .object({
    courseId: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid courseId'),
    materialId: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid materialId'),
    sourceChunkId: z
      .string()
      .refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid sourceChunkId')
      .optional(),
    questionText: z.string().trim().min(1, 'Question text is required'),
    questionType: z.enum(['mcq', 'true_false', 'short_answer']),
    difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
    options: z.array(z.string().trim()).optional(),
    correctAnswer: z.union([z.string(), z.boolean()]),
    explanation: z.string().trim().optional(),
  })
  .strict();

export const updateQuestionSchema = z
  .object({
    questionText: z.string().trim().min(1).optional(),
    questionType: z.enum(['mcq', 'true_false', 'short_answer']).optional(),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
    options: z.array(z.string().trim()).optional(),
    correctAnswer: z.union([z.string(), z.boolean()]).optional(),
    explanation: z.string().trim().optional(),
  })
  .strict();

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  courseId: z
    .string()
    .refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid courseId')
    .optional(),
  materialId: z
    .string()
    .refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid materialId')
    .optional(),
  questionType: z.enum(['mcq', 'true_false', 'short_answer']).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  validationStatus: z.enum(['pending', 'supported', 'not_supported', 'needs_review']).optional(),
  approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
});

const toInstructorQuestionDTO = (q) => ({
  id: q._id.toString(),
  course: q.course,
  material: q.material,
  sourceChunk: q.sourceChunk,
  questionText: q.questionText,
  questionType: q.questionType,
  difficulty: q.difficulty,
  options: q.options,
  explanation: q.explanation,
  validationStatus: q.validationStatus,
  approvalStatus: q.approvalStatus,
  createdAt: q.createdAt,
  updatedAt: q.updatedAt,
});

export const createQuestion = asyncHandler(async (req, res) => {
  const { courseId, materialId, sourceChunkId, ...fields } = req.body;

  const course = await Course.findById(courseId);
  if (!course) {
    return res.status(404).json({ error: 'Not Found', message: 'Course not found' });
  }
  if (course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to add questions to this course',
    });
  }

  const contentCheck = validateQuestionContent(fields);
  if (!contentCheck.valid) {
    return res.status(400).json({ error: 'Validation Error', details: contentCheck.errors });
  }

  const sourceCheck = await verifyQuestionSource({ courseId, materialId, sourceChunkId });
  if (!sourceCheck.valid) {
    return res.status(400).json({ error: 'Validation Error', details: sourceCheck.errors });
  }

  const isDup = await checkDuplicateQuestion({ courseId, questionText: fields.questionText });
  if (isDup) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'A question with this text already exists in the course',
    });
  }

  const question = await Question.create({
    course: courseId,
    material: materialId,
    sourceChunk: sourceChunkId,
    createdBy: req.user.id,
    ...fields,
    validationStatus: 'supported',
    approvalStatus: 'pending',
  });

  return res.status(201).json({ question: toInstructorQuestionDTO(question) });
});

export const listQuestions = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation Error',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  const { page, limit, courseId, materialId, questionType, difficulty, validationStatus, approvalStatus } =
    parsed.data;

  const ownedCourses = await Course.find({ instructor: req.user.id }).select('_id').lean();
  const ownedCourseIds = ownedCourses.map((c) => c._id.toString());

  if (courseId && !ownedCourseIds.includes(courseId)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to view questions for this course',
    });
  }

  const filter = {
    course: courseId ? courseId : { $in: ownedCourseIds },
  };
  if (materialId) filter.material = materialId;
  if (questionType) filter.questionType = questionType;
  if (difficulty) filter.difficulty = difficulty;
  if (validationStatus) filter.validationStatus = validationStatus;
  if (approvalStatus) filter.approvalStatus = approvalStatus;

  const [questions, total] = await Promise.all([
    Question.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Question.countDocuments(filter),
  ]);

  return res.status(200).json({
    questions: questions.map(toInstructorQuestionDTO),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getQuestionById = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ error: 'Not Found', message: 'Question not found' });
  }

  const course = await Course.findById(question.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to view this question',
    });
  }

  return res.status(200).json({ question: toInstructorQuestionDTO(question) });
});

export const approveQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id).select('+correctAnswer');
  if (!question) {
    return res.status(404).json({ error: 'Not Found', message: 'Question not found' });
  }

  const course = await Course.findById(question.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to approve this question',
    });
  }

  const check = await validateQuestionForApproval(question);
  if (!check.valid) {
    question.validationStatus = 'not_supported';
    await question.save();
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Question failed validation and cannot be approved',
      details: check.errors,
    });
  }

  question.validationStatus = 'supported';
  question.approvalStatus = 'approved';
  try {
    await question.save();
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'An approved question with this text already exists in the course',
      });
    }
    throw err;
  }

  return res.status(200).json({ question: toInstructorQuestionDTO(question) });
});

export const rejectQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ error: 'Not Found', message: 'Question not found' });
  }

  const course = await Course.findById(question.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to reject this question',
    });
  }

  question.approvalStatus = 'rejected';
  await question.save();

  return res.status(200).json({ question: toInstructorQuestionDTO(question) });
});

export const updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id).select('+correctAnswer');
  if (!question) {
    return res.status(404).json({ error: 'Not Found', message: 'Question not found' });
  }

  const course = await Course.findById(question.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to update this question',
    });
  }

  if (question.approvalStatus === 'approved') {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Approved questions cannot be edited directly',
    });
  }

  Object.assign(question, req.body);
  const contentCheck = validateQuestionContent(question);
  if (!contentCheck.valid) {
    return res.status(400).json({ error: 'Validation Error', details: contentCheck.errors });
  }

  question.validationStatus = 'supported';
  await question.save();

  return res.status(200).json({ question: toInstructorQuestionDTO(question) });
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ error: 'Not Found', message: 'Question not found' });
  }

  const course = await Course.findById(question.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to delete this question',
    });
  }

  const [usedInQuiz, usedInAnswer] = await Promise.all([
    Quiz.exists({ questions: question._id }),
    Answer.exists({ question: question._id }),
  ]);
  if (usedInQuiz || usedInAnswer) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Cannot delete a question that is used in a quiz or student attempt',
    });
  }

  await question.deleteOne();

  return res.status(200).json({ message: 'Question deleted successfully' });
});
