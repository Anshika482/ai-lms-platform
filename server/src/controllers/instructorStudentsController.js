import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';
import Attempt from '../models/Attempt.js';
import Answer from '../models/Answer.js';
import Progress from '../models/Progress.js';
import asyncHandler from '../middleware/asyncHandler.js';

export const getInstructorStudents = asyncHandler(async (req, res) => {
  const {
    search = '',
    courseId = '',
    status = '',
    sort = 'newest',
    page = 1,
    limit = 10,
  } = req.query;

  const ownedCourses = await Course.find({ instructor: req.user.id }).select('_id title').lean();
  const ownedCourseIds = ownedCourses.map((c) => c._id);

  if (ownedCourseIds.length === 0) {
    return res.status(200).json({
      students: [],
      courses: [],
      pagination: { page: 1, limit: Number(limit), total: 0, totalPages: 1 },
    });
  }

  const enrollmentFilter = {
    course: courseId ? courseId : { $in: ownedCourseIds },
  };
  if (courseId && !ownedCourseIds.some((id) => id.toString() === courseId)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to view students for this course',
    });
  }
  if (status) {
    enrollmentFilter.status = status;
  }

  const enrollments = await Enrollment.find(enrollmentFilter)
    .populate('student', 'name email profileImage isActive')
    .populate('course', 'title')
    .sort({ createdAt: sort === 'oldest' ? 1 : -1 })
    .lean();

  const searchLower = search.trim().toLowerCase();
  const studentMap = new Map();

  for (const enr of enrollments) {
    if (!enr.student) continue;
    const sId = enr.student._id.toString();
    if (searchLower) {
      const nameMatch = (enr.student.name || '').toLowerCase().includes(searchLower);
      const emailMatch = (enr.student.email || '').toLowerCase().includes(searchLower);
      if (!nameMatch && !emailMatch) continue;
    }

    if (!studentMap.has(sId)) {
      studentMap.set(sId, {
        studentId: sId,
        name: enr.student.name,
        email: enr.student.email,
        profileImage: enr.student.profileImage || null,
        isActive: enr.student.isActive,
        enrolledCourses: [],
        enrollmentDate: enr.createdAt,
        enrollmentStatus: enr.status,
      });
    }

    const entry = studentMap.get(sId);
    entry.enrolledCourses.push({
      courseId: enr.course?._id?.toString(),
      title: enr.course?.title || 'Course',
      status: enr.status,
      enrolledAt: enr.createdAt,
    });
  }

  const allStudents = Array.from(studentMap.values());
  const studentIds = allStudents.map((s) => s.studentId);

  const [attempts, progresses] = await Promise.all([
    Attempt.find({
      student: { $in: studentIds },
      course: { $in: ownedCourseIds },
    })
      .select('student score percentage status submittedAt createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    Progress.find({
      student: { $in: studentIds },
      course: { $in: ownedCourseIds },
    })
      .select('student course completionPercentage')
      .lean(),
  ]);

  const attemptStats = new Map();
  for (const a of attempts) {
    const sId = a.student.toString();
    if (!attemptStats.has(sId)) {
      attemptStats.set(sId, { count: 0, latestPercentage: null });
    }
    const st = attemptStats.get(sId);
    st.count += 1;
    if (st.latestPercentage === null && ['submitted', 'auto_submitted'].includes(a.status)) {
      st.latestPercentage = Math.round(a.percentage || 0);
    }
  }

  const progressMap = new Map();
  for (const p of progresses) {
    const sId = p.student.toString();
    if (!progressMap.has(sId)) progressMap.set(sId, []);
    progressMap.get(sId).push(p.completionPercentage || 0);
  }

  const enriched = allStudents.map((s) => {
    const stats = attemptStats.get(s.studentId) || { count: 0, latestPercentage: null };
    const progList = progressMap.get(s.studentId) || [];
    const avgProgress =
      progList.length > 0
        ? Math.round(progList.reduce((sum, v) => sum + v, 0) / progList.length)
        : null;

    return {
      ...s,
      quizzesAttempted: stats.count,
      latestQuizScore: stats.latestPercentage,
      courseProgress: avgProgress,
    };
  });

  if (sort === 'name') {
    enriched.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const paginated = enriched.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  return res.status(200).json({
    students: paginated,
    courses: ownedCourses.map((c) => ({ id: c._id.toString(), title: c.title })),
    pagination: { page: pageNum, limit: limitNum, total, totalPages },
  });
});

export const getInstructorStudentDetail = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const ownedCourses = await Course.find({ instructor: req.user.id }).select('_id title').lean();
  const ownedCourseIds = ownedCourses.map((c) => c._id);

  const enrollments = await Enrollment.find({
    student: studentId,
    course: { $in: ownedCourseIds },
  })
    .populate('course', 'title category difficulty')
    .lean();

  if (enrollments.length === 0) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Student is not enrolled in any of your courses',
    });
  }

  const student = await User.findById(studentId).select('name email profileImage isActive').lean();
  if (!student) {
    return res.status(404).json({ error: 'Not Found', message: 'Student not found' });
  }

  const [progresses, attempts] = await Promise.all([
    Progress.find({ student: studentId, course: { $in: ownedCourseIds } }).lean(),
    Attempt.find({ student: studentId, course: { $in: ownedCourseIds } })
      .populate('quiz', 'title customQuizId passingMarks totalMarks')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const progressByCourse = new Map(progresses.map((p) => [p.course.toString(), p]));
  const attemptIds = attempts.map((a) => a._id);
  const answers = await Answer.find({ attempt: { $in: attemptIds } })
    .select('attempt isCorrect answer')
    .lean();

  let correctAnswers = 0;
  let incorrectAnswers = 0;
  let unansweredQuestions = 0;
  for (const ans of answers) {
    const hasResponse =
      ans.answer !== undefined &&
      ans.answer !== null &&
      String(ans.answer).trim() !== '';
    if (!hasResponse) {
      unansweredQuestions += 1;
    } else if (ans.isCorrect === true) {
      correctAnswers += 1;
    } else if (ans.isCorrect === false) {
      incorrectAnswers += 1;
    }
  }

  const completedAttempts = attempts.filter((a) =>
    ['submitted', 'auto_submitted'].includes(a.status)
  );
  const totalMarksObtained = completedAttempts.reduce((sum, a) => sum + (a.score || 0), 0);
  const averageMarks =
    completedAttempts.length > 0
      ? Math.round((totalMarksObtained / completedAttempts.length) * 10) / 10
      : 0;

  return res.status(200).json({
    student: {
      id: student._id.toString(),
      name: student.name,
      email: student.email,
      profileImage: student.profileImage || null,
      isActive: student.isActive,
    },
    enrollments: enrollments.map((e) => {
      const cId = e.course?._id?.toString();
      const prog = cId ? progressByCourse.get(cId) : null;
      return {
        courseId: cId,
        title: e.course?.title || 'Course',
        category: e.course?.category || '',
        difficulty: e.course?.difficulty || '',
        status: e.status,
        enrolledAt: e.createdAt,
        completionPercentage: prog?.completionPercentage || 0,
      };
    }),
    performance: {
      totalAttempted: attempts.length,
      completedAttempts: completedAttempts.length,
      averageMarks,
      totalMarksObtained,
      correctAnswers,
      incorrectAnswers,
      unansweredQuestions,
      latestAttemptDate: attempts[0]?.submittedAt || attempts[0]?.createdAt || null,
    },
    attempts: attempts.map((a) => ({
      attemptId: a._id.toString(),
      quizId: a.quiz?._id?.toString(),
      quizTitle: a.quiz?.title || 'Quiz',
      customQuizId: a.quiz?.customQuizId || 'Legacy Quiz',
      courseTitle: a.course?.title || 'Course',
      marksObtained: a.score || 0,
      totalMarks: a.totalMarks || a.quiz?.totalMarks || 0,
      percentage: Math.round(a.percentage || 0),
      attemptNumber: a.attemptNumber || 1,
      attemptDate: a.submittedAt || a.createdAt,
      status: a.status,
      reviewStatus: a.reviewStatus,
      passed: a.passed,
    })),
  });
});

export const getInstructorAttemptDetail = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;

  const attempt = await Attempt.findById(attemptId)
    .populate('quiz', 'title customQuizId')
    .populate('student', 'name email')
    .populate('course', 'title instructor')
    .lean();

  if (!attempt) {
    return res.status(404).json({ error: 'Not Found', message: 'Attempt not found' });
  }

  if (attempt.course?.instructor?.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to view this attempt',
    });
  }

  const answers = await Answer.find({ attempt: attempt._id }).lean();
  const answerByQuestionId = new Map(answers.map((a) => [a.question.toString(), a]));

  const questions = (attempt.questionSnapshots || []).map((snap, index) => {
    const qId = (snap.questionId || snap.question || snap._id)?.toString();
    const ans = qId ? answerByQuestionId.get(qId) : null;
    return {
      order: index + 1,
      questionId: qId,
      answerId: ans?._id?.toString() || null,
      questionText: snap.questionText,
      questionType: snap.questionType,
      options: snap.options || [],
      correctAnswer: snap.correctAnswer,
      explanation: snap.explanation || '',
      maxMarks: snap.marks || 0,
      submittedAnswer: ans?.answer ?? null,
      isCorrect: ans?.isCorrect ?? null,
      marksAwarded: ans?.marksAwarded ?? 0,
      feedback: ans?.feedback || '',
      needsManualReview: Boolean(ans?.needsManualReview),
      reviewedBy: ans?.reviewedBy?.toString() || null,
      reviewedAt: ans?.reviewedAt || null,
    };
  });

  return res.status(200).json({
    attempt: {
      attemptId: attempt._id.toString(),
      quizTitle: attempt.quiz?.title || 'Quiz',
      customQuizId: attempt.quiz?.customQuizId || 'Legacy Quiz',
      studentName: attempt.student?.name || 'Student',
      studentEmail: attempt.student?.email || '',
      courseTitle: attempt.course?.title || 'Course',
      attemptNumber: attempt.attemptNumber || 1,
      submittedAt: attempt.submittedAt || attempt.createdAt,
      totalMarks: attempt.totalMarks || 0,
      marksObtained: attempt.score || 0,
      percentage: Math.round(attempt.percentage || 0),
      status: attempt.status,
      reviewStatus: attempt.reviewStatus,
      passed: attempt.passed,
    },
    questions,
  });
});
