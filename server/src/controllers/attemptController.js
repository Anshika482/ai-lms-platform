import mongoose from 'mongoose';
import { z } from 'zod';
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import Enrollment from '../models/Enrollment.js';
import Attempt from '../models/Attempt.js';
import Answer from '../models/Answer.js';
import AttemptEvent from '../models/AttemptEvent.js';
import Progress from '../models/Progress.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { shuffleArray } from '../services/shuffleService.js';
import { gradeSnapshotAnswer } from '../services/gradingService.js';

export const saveAnswersSchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z
              .string()
              .refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid questionId'),
            answer: z.union([z.string(), z.boolean()]),
          })
          .strict()
      )
      .min(1, 'At least one answer is required'),
  })
  .strict();

const toStudentSnapshotDTO = (snap) => ({
  questionId: snap.questionId.toString(),
  questionText: snap.questionText,
  questionType: snap.questionType,
  options: snap.options,
  marks: snap.marks,
});

const toStudentAttemptDTO = (attempt, savedAnswers = []) => {
  const now = Date.now();
  const remainingSeconds = attempt.deadline
    ? Math.max(0, Math.floor((new Date(attempt.deadline).getTime() - now) / 1000))
    : null;

  return {
    id: attempt._id.toString(),
    quiz: attempt.quiz,
    course: attempt.course,
    attemptNumber: attempt.attemptNumber,
    status: attempt.status,
    startedAt: attempt.startedAt,
    deadline: attempt.deadline,
    submittedAt: attempt.submittedAt,
    remainingSeconds: attempt.status === 'in_progress' ? remainingSeconds : 0,
    totalMarks: attempt.totalMarks,
    passingMarks: attempt.passingMarks,
    ...(attempt.status !== 'in_progress'
      ? {
          score: attempt.score,
          percentage: attempt.percentage,
          passed: attempt.passed,
        }
      : {}),
    questions: attempt.questionSnapshots.map(toStudentSnapshotDTO),
    savedAnswers: savedAnswers.map((a) => ({
      questionId: a.question.toString(),
      answer: a.answer,
    })),
  };
};

const finalizeAttempt = async (attempt, finalStatus = 'submitted') => {
  if (attempt.status !== 'in_progress') {
    return attempt;
  }

  const savedAnswers = await Answer.find({ attempt: attempt._id });
  const answerMap = new Map(savedAnswers.map((a) => [a.question.toString(), a]));

  let score = 0;
  for (const snap of attempt.questionSnapshots) {
    const qId = snap.questionId.toString();
    const existing = answerMap.get(qId);
    const graded = gradeSnapshotAnswer(snap, existing?.answer);
    score += graded.marksAwarded;

    if (existing) {
      existing.isCorrect = graded.isCorrect;
      existing.marksAwarded = graded.marksAwarded;
      existing.gradedBy = graded.gradedBy;
      await existing.save();
    }
  }

  const totalMarks = attempt.totalMarks || 0;
  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 10000) / 100 : 0;
  const passed = score >= (attempt.passingMarks || 0);
  const needsReview = attempt.questionSnapshots.some((s) => s.questionType === 'short_answer');

  const finalized = await Attempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        status: finalStatus,
        submittedAt: new Date(),
        score,
        percentage,
        passed,
        reviewStatus: needsReview ? 'pending_review' : 'not_required',
      },
    },
    { new: true }
  );

  if (!finalized) {
    return Attempt.findById(attempt._id);
  }

  await AttemptEvent.create({
    attempt: finalized._id,
    eventType: finalStatus === 'auto_submitted' ? 'attempt_auto_submitted' : 'attempt_submitted',
    eventData: { score, totalMarks, percentage, passed },
  });

  if (finalized.course) {
    const allCompleted = await Attempt.find({
      student: finalized.student,
      course: finalized.course,
      status: { $in: ['submitted', 'auto_submitted'] },
    }).select('percentage');

    const avg =
      allCompleted.length > 0
        ? Math.round(
            (allCompleted.reduce((s, a) => s + (a.percentage || 0), 0) / allCompleted.length) * 100
          ) / 100
        : 0;

    await Progress.findOneAndUpdate(
      { student: finalized.student, course: finalized.course },
      {
        $addToSet: { completedQuizzes: finalized.quiz },
        $set: { averageScore: avg, lastAccessedAt: new Date() },
      },
      { upsert: true, new: true }
    );
  }

  return finalized;
};

export const startAttempt = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz || quiz.status !== 'published') {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Published quiz not found',
    });
  }

  const enrolled = await Enrollment.exists({ course: quiz.course, student: req.user.id, status: 'active' });
  if (!enrolled) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You must be enrolled in this course to attempt the quiz',
    });
  }

  const now = new Date();
  if (quiz.startAt && now < new Date(quiz.startAt)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Quiz is not yet available',
    });
  }
  if (quiz.endAt && now > new Date(quiz.endAt)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Quiz availability window has closed',
    });
  }

  const existingCount = await Attempt.countDocuments({ quiz: quiz._id, student: req.user.id });
  if (existingCount >= (quiz.maxAttempts || 1)) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Maximum number of attempts reached for this quiz',
    });
  }

  const questions = await Question.find({
    _id: { $in: quiz.questions },
    course: quiz.course,
    validationStatus: 'supported',
    approvalStatus: 'approved',
  }).select('+correctAnswer');

  if (questions.length !== quiz.questions.length || questions.length === 0) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Quiz does not have valid approved questions',
    });
  }

  const qMap = new Map(questions.map((q) => [q._id.toString(), q]));
  let orderedQuestions = quiz.questions.map((id) => qMap.get(id.toString()));
  if (quiz.shuffleQuestions) {
    orderedQuestions = shuffleArray(orderedQuestions);
  }

  const perQuestionMarks =
    quiz.totalMarks && orderedQuestions.length > 0
      ? quiz.totalMarks / orderedQuestions.length
      : 1;

  const questionSnapshots = orderedQuestions.map((q) => ({
    questionId: q._id,
    questionText: q.questionText,
    questionType: q.questionType,
    options:
      quiz.shuffleOptions && q.questionType === 'mcq' ? shuffleArray(q.options) : q.options,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    marks: perQuestionMarks,
  }));

  const startedAt = new Date();
  const deadline = quiz.durationMinutes
    ? new Date(startedAt.getTime() + quiz.durationMinutes * 60 * 1000)
    : undefined;

  let attempt;
  try {
    attempt = await Attempt.create({
      quiz: quiz._id,
      course: quiz.course,
      student: req.user.id,
      attemptNumber: existingCount + 1,
      questionSnapshots,
      startedAt,
      deadline,
      status: 'in_progress',
      totalMarks: quiz.totalMarks || orderedQuestions.length,
      passingMarks: quiz.passingMarks || 0,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Concurrent attempt creation detected; please retry',
      });
    }
    throw err;
  }

  await AttemptEvent.create({
    attempt: attempt._id,
    eventType: 'attempt_started',
    eventData: { attemptNumber: attempt.attemptNumber },
  });

  return res.status(201).json({
    attempt: toStudentAttemptDTO(attempt, []),
  });
});

export const getAttempt = asyncHandler(async (req, res) => {
  let attempt = await Attempt.findById(req.params.attemptId).select(
    '+questionSnapshots.correctAnswer'
  );
  if (!attempt) {
    return res.status(404).json({ error: 'Not Found', message: 'Attempt not found' });
  }

  if (attempt.student.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to access this attempt',
    });
  }

  if (attempt.status === 'in_progress' && attempt.deadline && new Date() > new Date(attempt.deadline)) {
    attempt = await finalizeAttempt(attempt, 'auto_submitted');
  }

  const savedAnswers = await Answer.find({ attempt: attempt._id });

  return res.status(200).json({
    attempt: toStudentAttemptDTO(attempt, savedAnswers),
  });
});

export const saveAnswers = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.attemptId);
  if (!attempt) {
    return res.status(404).json({ error: 'Not Found', message: 'Attempt not found' });
  }

  if (attempt.student.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to modify this attempt',
    });
  }

  if (attempt.status !== 'in_progress') {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Cannot save answers to a submitted attempt',
    });
  }

  if (attempt.deadline && new Date() > new Date(attempt.deadline)) {
    const withCorrect = await Attempt.findById(attempt._id).select(
      '+questionSnapshots.correctAnswer'
    );
    await finalizeAttempt(withCorrect, 'auto_submitted');
    return res.status(409).json({
      error: 'Conflict',
      message: 'Attempt has expired and was auto-submitted',
    });
  }

  const snapMap = new Map(
    attempt.questionSnapshots.map((s) => [s.questionId.toString(), s])
  );

  for (const item of req.body.answers) {
    const snap = snapMap.get(item.questionId);
    if (!snap) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Question ${item.questionId} does not belong to this attempt`,
      });
    }

    if (snap.questionType === 'true_false' && typeof item.answer !== 'boolean') {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'True/false answer must be a boolean',
      });
    }
    if (
      (snap.questionType === 'mcq' || snap.questionType === 'short_answer') &&
      typeof item.answer !== 'string'
    ) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `${snap.questionType} answer must be a string`,
      });
    }
  }

  for (const item of req.body.answers) {
    await Answer.findOneAndUpdate(
      { attempt: attempt._id, question: item.questionId },
      { $set: { answer: item.answer } },
      { upsert: true, new: true }
    );
  }

  await AttemptEvent.create({
    attempt: attempt._id,
    eventType: 'answer_saved',
    eventData: { count: req.body.answers.length },
  });

  const savedAnswers = await Answer.find({ attempt: attempt._id });

  return res.status(200).json({
    savedCount: req.body.answers.length,
    savedAnswers: savedAnswers.map((a) => ({
      questionId: a.question.toString(),
      answer: a.answer,
    })),
  });
});

export const submitAttempt = asyncHandler(async (req, res) => {
  let attempt = await Attempt.findById(req.params.attemptId).select(
    '+questionSnapshots.correctAnswer'
  );
  if (!attempt) {
    return res.status(404).json({ error: 'Not Found', message: 'Attempt not found' });
  }

  if (attempt.student.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to submit this attempt',
    });
  }

  if (attempt.status === 'in_progress') {
    const expired = attempt.deadline && new Date() > new Date(attempt.deadline);
    attempt = await finalizeAttempt(attempt, expired ? 'auto_submitted' : 'submitted');
  }

  const savedAnswers = await Answer.find({ attempt: attempt._id });

  return res.status(200).json({
    attempt: toStudentAttemptDTO(attempt, savedAnswers),
  });
});
