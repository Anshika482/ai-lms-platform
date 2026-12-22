import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import Quiz from '../src/models/Quiz.js';
import Attempt from '../src/models/Attempt.js';
import Answer from '../src/models/Answer.js';

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: '1h' });

const run = async () => {
  await mongoose.connect(env.mongodbUri);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const ts = Date.now();
  const createdIds = { users: [], courses: [], quizzes: [], attempts: [], answers: [] };

  try {
    const pwHash = await bcrypt.hash('Password123!', 10);
    const inst1 = await User.create({
      name: 'Analytics Inst 1',
      email: `an-inst1-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
    });
    const inst2 = await User.create({
      name: 'Analytics Inst 2',
      email: `an-inst2-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
    });
    const stu1 = await User.create({
      name: 'Analytics Stu 1',
      email: `an-stu1-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'student',
    });
    createdIds.users.push(inst1._id, inst2._id, stu1._id);

    const inst1Token = signToken(inst1);
    const inst2Token = signToken(inst2);

    const c1 = await Course.create({
      title: `AN Course 1 ${ts}`,
      description: 'Course 1',
      instructor: inst1._id,
      status: 'published',
    });
    const c2 = await Course.create({
      title: `AN Course 2 ${ts}`,
      description: 'Course 2',
      instructor: inst2._id,
      status: 'published',
    });
    createdIds.courses.push(c1._id, c2._id);

    await Enrollment.create({ student: stu1._id, course: c1._id, status: 'active' });

    const q1Id = new mongoose.Types.ObjectId();
    const q2Id = new mongoose.Types.ObjectId();
    const quiz1 = await Quiz.create({
      course: c1._id,
      title: `AN Quiz 1 ${ts}`,
      customQuizId: `ANQ1${ts}`,
      questions: [q1Id, q2Id],
      durationMinutes: 15,
      totalMarks: 10,
      passingMarks: 5,
      status: 'published',
      createdBy: inst1._id,
    });
    createdIds.quizzes.push(quiz1._id);

    // Multiple attempts by same student (1 submitted, 1 in_progress)
    const att1 = await Attempt.create({
      quiz: quiz1._id,
      student: stu1._id,
      course: c1._id,
      attemptNumber: 1,
      status: 'submitted',
      totalMarks: 10,
      score: 5,
      percentage: 50,
      passed: true,
      submittedAt: new Date(),
      questionSnapshots: [
        { questionId: q1Id, questionText: 'MCQ 1', questionType: 'mcq', correctAnswer: 'A', marks: 5 },
        { questionId: q2Id, questionText: 'Written 1', questionType: 'short_answer', correctAnswer: 'Sample', marks: 5 },
      ],
    });
    const att2 = await Attempt.create({
      quiz: quiz1._id,
      student: stu1._id,
      course: c1._id,
      attemptNumber: 2,
      status: 'in_progress',
      totalMarks: 10,
      score: 0,
      percentage: 0,
    });
    createdIds.attempts.push(att1._id, att2._id);

    const ans1 = await Answer.create({
      attempt: att1._id,
      question: q1Id,
      student: stu1._id,
      answer: 'A',
      isCorrect: true,
      marksAwarded: 5,
      gradedBy: 'auto',
    });
    const ans2 = await Answer.create({
      attempt: att1._id,
      question: q2Id,
      student: stu1._id,
      answer: 'Pending written answer',
      marksAwarded: 0,
      gradedBy: 'instructor',
    });
    createdIds.answers.push(ans1._id, ans2._id);

    // 1. Overview & unique-student accuracy
    const res1 = await fetch(`${baseUrl}/instructor/analytics`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.overview.totalCourses, 1);
    assert.equal(body1.overview.uniqueEnrolledStudents, 1);
    assert.equal(body1.overview.totalAttempts, 2);
    assert.equal(body1.overview.completedAttempts, 1);
    assert.equal(body1.overview.inProgressAttempts, 1);
    assert.equal(body1.overview.uniqueAttemptStudents, 1);
    assert.equal(body1.overview.averageQuizScore, 50);
    console.log('1. Overview, unique-student, and completed/in-progress counts: PASS');

    // 2. Pending written answer not counted as incorrect
    const writtenQ = body1.questionAnalytics.find((q) => q.questionId === q2Id.toString());
    assert.equal(writtenQ.pendingEvaluations, 1);
    assert.equal(writtenQ.incorrectResponses, 0);
    console.log('2. Pending written answer not counted as incorrect: PASS');

    // 3. Cross-instructor course & quiz isolation (403)
    const crossCourseRes = await fetch(`${baseUrl}/instructor/analytics?courseId=${c2._id}`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(crossCourseRes.status, 403);

    const crossQuizRes = await fetch(`${baseUrl}/instructor/analytics?quizId=${quiz1._id}`, {
      headers: { Authorization: `Bearer ${inst2Token}` },
    });
    assert.equal(crossQuizRes.status, 403);
    console.log('3. Cross-instructor course/quiz analytics blocked (403): PASS');

    // 4. Invalid ObjectId & invalid date range rejected (400)
    const badIdRes = await fetch(`${baseUrl}/instructor/analytics?courseId=invalid-id`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(badIdRes.status, 400);

    const badDateRes = await fetch(
      `${baseUrl}/instructor/analytics?startDate=2026-12-10&endDate=2026-12-01`,
      { headers: { Authorization: `Bearer ${inst1Token}` } }
    );
    assert.equal(badDateRes.status, 400);
    console.log('4. Invalid ObjectId and date range rejected (400): PASS');

    // 5. CSV export respects ownership and returns text/csv
    const csvRes = await fetch(`${baseUrl}/instructor/analytics/export?type=quizzes`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.headers.get('content-type').includes('text/csv'));
    const csvText = await csvRes.text();
    assert.ok(csvText.includes(`ANQ1${ts}`));
    console.log('5. CSV export returns scoped text/csv: PASS');
  } finally {
    await Answer.deleteMany({ _id: { $in: createdIds.answers } });
    await Attempt.deleteMany({ _id: { $in: createdIds.attempts } });
    await Quiz.deleteMany({ _id: { $in: createdIds.quizzes } });
    await Enrollment.deleteMany({ course: { $in: createdIds.courses } });
    await Course.deleteMany({ _id: { $in: createdIds.courses } });
    await User.deleteMany({ _id: { $in: createdIds.users } });
    server.close();
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error('Instructor analytics test FAILED:', err);
  process.exit(1);
});
