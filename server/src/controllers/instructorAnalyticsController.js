import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Quiz from '../models/Quiz.js';
import Attempt from '../models/Attempt.js';
import Answer from '../models/Answer.js';
import Progress from '../models/Progress.js';
import asyncHandler from '../middleware/asyncHandler.js';

const parseDateRange = ({ range = 'all', startDate, endDate }) => {
  const now = new Date();
  if (startDate || endDate) {
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;
    if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) {
      return { error: 'Invalid custom date range' };
    }
    if (start && end && start > end) {
      return { error: 'startDate must be before endDate' };
    }
    return { start, end };
  }
  if (range === '7d') return { start: new Date(now.getTime() - 7 * 86400000), end: now };
  if (range === '30d') return { start: new Date(now.getTime() - 30 * 86400000), end: now };
  if (range === '90d') return { start: new Date(now.getTime() - 90 * 86400000), end: now };
  return { start: null, end: null };
};

const buildDateMatch = (start, end) => {
  if (!start && !end) return null;
  const cond = {};
  if (start) cond.$gte = start;
  if (end) cond.$lte = end;
  return cond;
};

const computeAnalyticsData = async (instructorId, query) => {
  const { range = 'all', startDate, endDate, courseId = '', quizId = '' } = query;

  if (courseId && !mongoose.Types.ObjectId.isValid(courseId)) {
    return { status: 400, error: 'Invalid courseId' };
  }
  if (quizId && !mongoose.Types.ObjectId.isValid(quizId)) {
    return { status: 400, error: 'Invalid quizId' };
  }

  const dateRange = parseDateRange({ range, startDate, endDate });
  if (dateRange.error) {
    return { status: 400, error: dateRange.error };
  }

  const ownedCourses = await Course.find({ instructor: instructorId })
    .select('_id title status')
    .lean();
  const ownedCourseIds = ownedCourses.map((c) => c._id);

  if (courseId && !ownedCourseIds.some((id) => id.toString() === courseId)) {
    return { status: 403, error: 'You do not have permission to view analytics for this course' };
  }

  const scopedCourseIds = courseId
    ? [new mongoose.Types.ObjectId(courseId)]
    : ownedCourseIds;

  const quizFilter = { course: { $in: scopedCourseIds } };
  if (quizId) {
    const requestedQuiz = await Quiz.findById(quizId).select('course').lean();
    if (!requestedQuiz) {
      return { status: 404, error: 'Quiz not found' };
    }
    if (!ownedCourseIds.some((id) => id.toString() === requestedQuiz.course.toString())) {
      return { status: 403, error: 'You do not have permission to view analytics for this quiz' };
    }
    quizFilter._id = new mongoose.Types.ObjectId(quizId);
  }

  const quizzes = await Quiz.find(quizFilter)
    .select('_id title customQuizId course status totalMarks passingMarks')
    .lean();
  const scopedQuizIds = quizzes.map((q) => q._id);

  const dateCond = buildDateMatch(dateRange.start, dateRange.end);
  const enrollmentFilter = { course: { $in: scopedCourseIds } };
  if (dateCond) enrollmentFilter.createdAt = dateCond;

  const attemptFilter = {
    course: { $in: scopedCourseIds },
    quiz: { $in: scopedQuizIds },
  };
  if (dateCond) attemptFilter.createdAt = dateCond;

  const [enrollments, attempts, progresses] = await Promise.all([
    Enrollment.find(enrollmentFilter).select('student course status createdAt').lean(),
    Attempt.find(attemptFilter)
      .select('_id student course quiz status score totalMarks percentage passed questionSnapshots createdAt')
      .lean(),
    Progress.find({ course: { $in: scopedCourseIds } })
      .select('student course completionPercentage')
      .lean(),
  ]);

  const attemptIds = attempts.map((a) => a._id);
  const answers =
    attemptIds.length > 0
      ? await Answer.find({ attempt: { $in: attemptIds } })
          .select('attempt question answer isCorrect marksAwarded gradedBy reviewedAt')
          .lean()
      : [];

  // Overview
  const uniqueEnrolledStudents = new Set(enrollments.map((e) => e.student.toString())).size;
  const activeEnrollments = enrollments.filter((e) => e.status === 'active').length;
  const completedEnrollments = enrollments.filter((e) => e.status === 'completed').length;
  const completedAttempts = attempts.filter((a) =>
    ['submitted', 'auto_submitted'].includes(a.status)
  );
  const inProgressAttempts = attempts.filter((a) => a.status === 'in_progress').length;
  const uniqueAttemptStudents = new Set(attempts.map((a) => a.student.toString())).size;
  const avgQuizScore =
    completedAttempts.length > 0
      ? Math.round(
          (completedAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) /
            completedAttempts.length) *
            10
        ) / 10
      : 0;
  const courseCompletionRate =
    enrollments.length > 0
      ? Math.round((completedEnrollments / enrollments.length) * 1000) / 10
      : 0;

  const overview = {
    totalCourses: scopedCourseIds.length,
    totalEnrollments: enrollments.length,
    uniqueEnrolledStudents,
    activeEnrollments,
    completedEnrollments,
    totalQuizzes: quizzes.length,
    totalAttempts: attempts.length,
    completedAttempts: completedAttempts.length,
    inProgressAttempts,
    uniqueAttemptStudents,
    averageQuizScore: avgQuizScore,
    courseCompletionRate,
  };

  // Course-wise analytics
  const courseMap = new Map(ownedCourses.map((c) => [c._id.toString(), c]));
  const courseAnalytics = scopedCourseIds.map((cId) => {
    const idStr = cId.toString();
    const c = courseMap.get(idStr);
    const cEnr = enrollments.filter((e) => e.course.toString() === idStr);
    const cActive = cEnr.filter((e) => e.status === 'active').length;
    const cComp = cEnr.filter((e) => e.status === 'completed').length;
    const cProg = progresses.filter((p) => p.course.toString() === idStr);
    const avgProg =
      cProg.length > 0
        ? Math.round(
            (cProg.reduce((sum, p) => sum + (p.completionPercentage || 0), 0) / cProg.length) * 10
          ) / 10
        : 0;
    const cQuizzes = quizzes.filter((q) => q.course.toString() === idStr && q.status === 'published');
    const cAttempts = attempts.filter((a) => a.course.toString() === idStr);
    const cCompAttempts = cAttempts.filter((a) => ['submitted', 'auto_submitted'].includes(a.status));
    const cAvgScore =
      cCompAttempts.length > 0
        ? Math.round(
            (cCompAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) /
              cCompAttempts.length) *
              10
          ) / 10
        : 0;

    return {
      courseId: idStr,
      title: c?.title || 'Course',
      status: c?.status || 'draft',
      totalEnrolled: cEnr.length,
      activeStudents: cActive,
      completedEnrollments: cComp,
      averageProgress: avgProg,
      completionRate: cEnr.length > 0 ? Math.round((cComp / cEnr.length) * 1000) / 10 : 0,
      publishedQuizzes: cQuizzes.length,
      totalAttempts: cAttempts.length,
      uniqueParticipants: new Set(cAttempts.map((a) => a.student.toString())).size,
      averageScore: cAvgScore,
    };
  });

  // Quiz-wise analytics
  const quizAnalytics = quizzes.map((q) => {
    const qIdStr = q._id.toString();
    const cIdStr = q.course.toString();
    const eligible = enrollments.filter((e) => e.course.toString() === cIdStr).length;
    const qAttempts = attempts.filter((a) => a.quiz.toString() === qIdStr);
    const qComp = qAttempts.filter((a) => ['submitted', 'auto_submitted'].includes(a.status));
    const qInProg = qAttempts.filter((a) => a.status === 'in_progress').length;
    const scores = qComp.map((a) => a.percentage || 0);
    const avg =
      scores.length > 0
        ? Math.round((scores.reduce((s, v) => s + v, 0) / scores.length) * 10) / 10
        : 0;
    const highest = scores.length > 0 ? Math.round(Math.max(...scores) * 10) / 10 : 0;
    const lowest = scores.length > 0 ? Math.round(Math.min(...scores) * 10) / 10 : 0;
    const hasPassThreshold = q.passingMarks != null && q.passingMarks > 0;
    const passedCount = hasPassThreshold ? qComp.filter((a) => a.passed).length : 0;
    const passPct =
      hasPassThreshold && qComp.length > 0
        ? Math.round((passedCount / qComp.length) * 1000) / 10
        : null;
    const failPct =
      hasPassThreshold && qComp.length > 0
        ? Math.round(((qComp.length - passedCount) / qComp.length) * 1000) / 10
        : null;

    return {
      quizId: qIdStr,
      title: q.title,
      customQuizId: q.customQuizId || 'Legacy Quiz',
      courseTitle: courseMap.get(cIdStr)?.title || 'Course',
      eligibleStudents: eligible,
      uniqueAttempted: new Set(qAttempts.map((a) => a.student.toString())).size,
      totalAttempts: qAttempts.length,
      completedAttempts: qComp.length,
      inProgressAttempts: qInProg,
      averageScore: avg,
      highestScore: highest,
      lowestScore: lowest,
      passPercentage: passPct,
      failPercentage: failPct,
      completionRate:
        qAttempts.length > 0 ? Math.round((qComp.length / qAttempts.length) * 1000) / 10 : 0,
    };
  });

  // Question-wise analytics
  const answersByAttemptQuestion = new Map(
    answers.map((a) => [`${a.attempt.toString()}:${a.question.toString()}`, a])
  );
  const questionStatsMap = new Map();

  for (const att of completedAttempts) {
    for (const snap of att.questionSnapshots || []) {
      const qId = (snap.questionId || snap.question || snap._id)?.toString();
      if (!qId) continue;
      if (!questionStatsMap.has(qId)) {
        questionStatsMap.set(qId, {
          questionId: qId,
          questionText: snap.questionText,
          questionType: snap.questionType,
          totalResponses: 0,
          correctResponses: 0,
          incorrectResponses: 0,
          unansweredResponses: 0,
          pendingEvaluations: 0,
          totalMarksAwarded: 0,
        });
      }
      const st = questionStatsMap.get(qId);
      const ans = answersByAttemptQuestion.get(`${att._id.toString()}:${qId}`);
      const hasAnswer =
        ans && ans.answer !== undefined && ans.answer !== null && String(ans.answer).trim() !== '';

      st.totalResponses += 1;
      if (!hasAnswer) {
        st.unansweredResponses += 1;
      } else if (snap.questionType === 'short_answer' && ans.gradedBy === 'instructor' && !ans.reviewedAt) {
        st.pendingEvaluations += 1;
      } else if (ans.isCorrect === true) {
        st.correctResponses += 1;
      } else if (ans.isCorrect === false) {
        st.incorrectResponses += 1;
      }
      st.totalMarksAwarded += ans?.marksAwarded || 0;
    }
  }

  const questionAnalytics = Array.from(questionStatsMap.values()).map((st) => {
    const gradable = st.totalResponses - st.pendingEvaluations;
    return {
      ...st,
      correctPercentage:
        gradable > 0 ? Math.round((st.correctResponses / gradable) * 1000) / 10 : 0,
      incorrectPercentage:
        gradable > 0 ? Math.round((st.incorrectResponses / gradable) * 1000) / 10 : 0,
      averageMarksAwarded:
        st.totalResponses > 0
          ? Math.round((st.totalMarksAwarded / st.totalResponses) * 10) / 10
          : 0,
    };
  });

  // Charts
  const trendMap = new Map();
  for (const e of enrollments) {
    const day = new Date(e.createdAt).toISOString().slice(0, 10);
    trendMap.set(day, (trendMap.get(day) || 0) + 1);
  }
  const enrollmentTrend = Array.from(trendMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));

  const buckets = { '0-40%': 0, '41-60%': 0, '61-80%': 0, '81-100%': 0 };
  for (const a of completedAttempts) {
    const p = a.percentage || 0;
    if (p <= 40) buckets['0-40%'] += 1;
    else if (p <= 60) buckets['41-60%'] += 1;
    else if (p <= 80) buckets['61-80%'] += 1;
    else buckets['81-100%'] += 1;
  }
  const scoreDistribution = Object.entries(buckets).map(([rangeLabel, count]) => ({
    range: rangeLabel,
    count,
  }));

  return {
    status: 200,
    data: {
      filters: {
        courses: ownedCourses.map((c) => ({ id: c._id.toString(), title: c.title })),
        quizzes: quizzes.map((q) => ({ id: q._id.toString(), title: q.title })),
      },
      overview,
      courseAnalytics,
      quizAnalytics,
      questionAnalytics,
      charts: {
        enrollmentTrend,
        scoreDistribution,
        courseCompletion: courseAnalytics.map((c) => ({
          title: c.title,
          active: c.activeStudents,
          completed: c.completedEnrollments,
        })),
        quizPerformance: quizAnalytics.map((q) => ({
          title: q.customQuizId !== 'Legacy Quiz' ? q.customQuizId : q.title,
          averageScore: q.averageScore,
          highestScore: q.highestScore,
          lowestScore: q.lowestScore,
        })),
        quizParticipation: quizAnalytics.map((q) => ({
          title: q.customQuizId !== 'Legacy Quiz' ? q.customQuizId : q.title,
          eligible: q.eligibleStudents,
          attempted: q.uniqueAttempted,
        })),
        questionDifficulty: questionAnalytics.map((q, i) => ({
          label: `Q${i + 1}`,
          incorrectPercentage: q.incorrectPercentage,
          pendingEvaluations: q.pendingEvaluations,
        })),
      },
    },
  };
};

export const getInstructorAnalytics = asyncHandler(async (req, res) => {
  const result = await computeAnalyticsData(req.user.id, req.query);
  if (result.status !== 200) {
    return res.status(result.status).json({ error: 'Analytics Error', message: result.error });
  }
  return res.status(200).json(result.data);
});

const csvEscape = (val) => {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportInstructorAnalyticsCsv = asyncHandler(async (req, res) => {
  const result = await computeAnalyticsData(req.user.id, req.query);
  if (result.status !== 200) {
    return res.status(result.status).json({ error: 'Analytics Error', message: result.error });
  }

  const { type = 'overview' } = req.query;
  const { overview, courseAnalytics, quizAnalytics, questionAnalytics } = result.data;
  let rows = [];

  if (type === 'courses') {
    rows = [
      ['Course', 'Status', 'Total Enrolled', 'Active', 'Completed', 'Completion %', 'Published Quizzes', 'Total Attempts', 'Avg Score %'],
      ...courseAnalytics.map((c) => [
        c.title, c.status, c.totalEnrolled, c.activeStudents, c.completedEnrollments,
        c.completionRate, c.publishedQuizzes, c.totalAttempts, c.averageScore,
      ]),
    ];
  } else if (type === 'quizzes') {
    rows = [
      ['Quiz', 'Custom ID', 'Course', 'Eligible', 'Unique Attempted', 'Total Attempts', 'Completed', 'In Progress', 'Avg %', 'Highest %', 'Lowest %'],
      ...quizAnalytics.map((q) => [
        q.title, q.customQuizId, q.courseTitle, q.eligibleStudents, q.uniqueAttempted,
        q.totalAttempts, q.completedAttempts, q.inProgressAttempts, q.averageScore, q.highestScore, q.lowestScore,
      ]),
    ];
  } else if (type === 'questions') {
    rows = [
      ['Question', 'Type', 'Responses', 'Correct', 'Incorrect', 'Unanswered', 'Pending Review', 'Correct %', 'Incorrect %'],
      ...questionAnalytics.map((q) => [
        q.questionText, q.questionType, q.totalResponses, q.correctResponses,
        q.incorrectResponses, q.unansweredResponses, q.pendingEvaluations, q.correctPercentage, q.incorrectPercentage,
      ]),
    ];
  } else {
    rows = [
      ['Metric', 'Value'],
      ...Object.entries(overview).map(([k, v]) => [k, v]),
    ];
  }

  const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="learnova-analytics-${type}.csv"`);
  return res.status(200).send(csv);
});
