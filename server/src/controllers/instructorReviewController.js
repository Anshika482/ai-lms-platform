import { z } from 'zod';
import Course from '../models/Course.js';
import Attempt from '../models/Attempt.js';
import Answer from '../models/Answer.js';
import Progress from '../models/Progress.js';
import asyncHandler from '../middleware/asyncHandler.js';

export const reviewAnswerSchema = z
  .object({
    marksAwarded: z.number().min(0, 'Marks cannot be negative'),
    feedback: z.string().trim().max(2000).optional(),
  })
  .strict();

export const getPendingReviewAttempts = asyncHandler(async (req, res) => {
  const ownedCourses = await Course.find({ instructor: req.user.id }).select('_id').lean();
  const ownedCourseIds = ownedCourses.map((c) => c._id);

  const attempts = await Attempt.find({
    course: { $in: ownedCourseIds },
    reviewStatus: 'pending_review',
    status: { $in: ['submitted', 'auto_submitted'] },
  })
    .populate('quiz', 'title')
    .populate('student', 'name email')
    .sort({ submittedAt: 1 });

  return res.status(200).json({
    attempts: attempts.map((a) => ({
      attemptId: a._id.toString(),
      quizTitle: a.quiz?.title || 'Quiz',
      student: a.student ? { id: a.student._id.toString(), name: a.student.name, email: a.student.email } : null,
      attemptNumber: a.attemptNumber,
      score: a.score,
      totalMarks: a.totalMarks,
      submittedAt: a.submittedAt,
    })),
  });
});

export const reviewAnswer = asyncHandler(async (req, res) => {
  const { attemptId, answerId } = req.params;
  const { marksAwarded, feedback } = req.body;

  const attempt = await Attempt.findById(attemptId);
  if (!attempt || attempt.status === 'in_progress') {
    return res.status(404).json({ error: 'Not Found', message: 'Submitted attempt not found' });
  }

  const course = await Course.findById(attempt.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to review this attempt',
    });
  }

  const answer = await Answer.findOne({ _id: answerId, attempt: attempt._id });
  if (!answer) {
    return res.status(404).json({ error: 'Not Found', message: 'Answer not found in this attempt' });
  }

  if (answer.gradedBy !== 'instructor') {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Only answers marked for manual review can be reviewed',
    });
  }

  if (answer.reviewedAt) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'This answer has already been reviewed',
    });
  }

  const snapshot = attempt.questionSnapshots.find(
    (s) => s.questionId.toString() === answer.question.toString()
  );
  const maxMarks = snapshot ? snapshot.marks : 0;

  if (marksAwarded > maxMarks) {
    return res.status(400).json({
      error: 'Validation Error',
      message: `Awarded marks (${marksAwarded}) cannot exceed maximum marks (${maxMarks})`,
    });
  }

  const updatedAnswer = await Answer.findOneAndUpdate(
    {
      _id: answerId,
      attempt: attempt._id,
      gradedBy: 'instructor',
      reviewedAt: { $exists: false },
    },
    {
      $set: {
        marksAwarded,
        isCorrect: marksAwarded > 0,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        ...(feedback !== undefined ? { feedback } : {}),
      },
    },
    { new: true }
  );

  if (!updatedAnswer) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'This answer has already been reviewed',
    });
  }

  const allAnswers = await Answer.find({ attempt: attempt._id });
  const newScore = allAnswers.reduce((sum, a) => sum + (a.marksAwarded || 0), 0);
  const totalMarks = attempt.totalMarks || 0;
  const newPercentage = totalMarks > 0 ? Math.round((newScore / totalMarks) * 10000) / 100 : 0;
  const stillPending = allAnswers.some((a) => a.gradedBy === 'instructor' && !a.reviewedAt);

  attempt.score = newScore;
  attempt.percentage = newPercentage;
  attempt.passed = newScore >= (attempt.passingMarks || 0);
  attempt.reviewStatus = stillPending ? 'pending_review' : 'reviewed';
  await attempt.save();

  const allCompleted = await Attempt.find({
    student: attempt.student,
    course: attempt.course,
    status: { $in: ['submitted', 'auto_submitted'] },
  }).select('percentage');

  const avg =
    allCompleted.length > 0
      ? Math.round(
          (allCompleted.reduce((s, a) => s + (a.percentage || 0), 0) / allCompleted.length) * 100
        ) / 100
      : 0;

  await Progress.findOneAndUpdate(
    { student: attempt.student, course: attempt.course },
    { $set: { averageScore: avg, lastAccessedAt: new Date() } }
  );

  return res.status(200).json({
    attemptId: attempt._id.toString(),
    score: attempt.score,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    passed: attempt.passed,
    reviewStatus: attempt.reviewStatus,
    answer: {
      id: updatedAnswer._id.toString(),
      marksAwarded: updatedAnswer.marksAwarded,
      feedback: updatedAnswer.feedback,
      reviewedAt: updatedAnswer.reviewedAt,
    },
  });
});
