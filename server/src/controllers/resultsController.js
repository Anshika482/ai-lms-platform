import { z } from 'zod';
import Attempt from '../models/Attempt.js';
import Answer from '../models/Answer.js';
import Quiz from '../models/Quiz.js';
import Course from '../models/Course.js';
import asyncHandler from '../middleware/asyncHandler.js';

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const getStudentResults = asyncHandler(async (req, res) => {
  const parsed = paginationSchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation Error', message: 'Invalid pagination parameters' });
  }

  const { page, limit } = parsed.data;
  const filter = {
    student: req.user.id,
    status: { $in: ['submitted', 'auto_submitted'] },
  };

  const [attempts, total] = await Promise.all([
    Attempt.find(filter)
      .populate('quiz', 'title')
      .populate('course', 'title')
      .sort({ submittedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Attempt.countDocuments(filter),
  ]);

  return res.status(200).json({
    results: attempts.map((a) => ({
      attemptId: a._id.toString(),
      quizTitle: a.quiz?.title || 'Quiz',
      courseTitle: a.course?.title || 'Course',
      attemptNumber: a.attemptNumber,
      score: a.score,
      totalMarks: a.totalMarks,
      percentage: a.percentage,
      passed: a.passed,
      reviewStatus: a.reviewStatus,
      submittedAt: a.submittedAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getStudentResultById = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.attemptId)
    .populate('quiz', 'title description')
    .populate('course', 'title');

  if (!attempt || attempt.status === 'in_progress') {
    return res.status(404).json({ error: 'Not Found', message: 'Submitted result not found' });
  }

  if (attempt.student.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to view this result',
    });
  }

  const answers = await Answer.find({ attempt: attempt._id });
  const answerMap = new Map(answers.map((a) => [a.question.toString(), a]));

  const questions = attempt.questionSnapshots.map((snap) => {
    const ans = answerMap.get(snap.questionId.toString());
    return {
      questionId: snap.questionId.toString(),
      questionText: snap.questionText,
      questionType: snap.questionType,
      options: snap.options,
      maxMarks: snap.marks,
      submittedAnswer: ans ? ans.answer : null,
      marksAwarded: ans ? ans.marksAwarded : 0,
      feedback: ans?.feedback || null,
      reviewedAt: ans?.reviewedAt || null,
    };
  });

  return res.status(200).json({
    result: {
      attemptId: attempt._id.toString(),
      quiz: { id: attempt.quiz?._id?.toString(), title: attempt.quiz?.title },
      course: { id: attempt.course?._id?.toString(), title: attempt.course?.title },
      attemptNumber: attempt.attemptNumber,
      status: attempt.status,
      reviewStatus: attempt.reviewStatus,
      score: attempt.score,
      totalMarks: attempt.totalMarks,
      percentage: attempt.percentage,
      passed: attempt.passed,
      submittedAt: attempt.submittedAt,
      questions,
    },
  });
});

export const getQuizHistory = asyncHandler(async (req, res) => {
  const parsed = paginationSchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation Error', message: 'Invalid pagination parameters' });
  }

  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) {
    return res.status(404).json({ error: 'Not Found', message: 'Quiz not found' });
  }

  const { page, limit } = parsed.data;

  if (req.user.role === 'instructor') {
    const course = await Course.findById(quiz.course);
    if (!course || course.instructor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view history for this quiz',
      });
    }

    const filter = { quiz: quiz._id };
    const [attempts, total] = await Promise.all([
      Attempt.find(filter)
        .populate('student', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Attempt.countDocuments(filter),
    ]);

    return res.status(200).json({
      history: attempts.map((a) => ({
        attemptId: a._id.toString(),
        student: a.student ? { id: a.student._id.toString(), name: a.student.name, email: a.student.email } : null,
        attemptNumber: a.attemptNumber,
        status: a.status,
        reviewStatus: a.reviewStatus,
        score: a.status === 'in_progress' ? null : a.score,
        totalMarks: a.totalMarks,
        percentage: a.status === 'in_progress' ? null : a.percentage,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }

  const filter = { quiz: quiz._id, student: req.user.id };
  const [attempts, total] = await Promise.all([
    Attempt.find(filter)
      .sort({ attemptNumber: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Attempt.countDocuments(filter),
  ]);

  return res.status(200).json({
    history: attempts.map((a) => ({
      attemptId: a._id.toString(),
      attemptNumber: a.attemptNumber,
      status: a.status,
      reviewStatus: a.reviewStatus,
      score: a.status === 'in_progress' ? null : a.score,
      totalMarks: a.totalMarks,
      percentage: a.status === 'in_progress' ? null : a.percentage,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});
