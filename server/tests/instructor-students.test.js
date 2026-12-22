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
      name: 'Inst One',
      email: `is-inst1-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
    });
    const inst2 = await User.create({
      name: 'Inst Two',
      email: `is-inst2-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
    });
    const student1 = await User.create({
      name: 'Stu One',
      email: `is-stu1-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'student',
    });
    const unrelatedStudent = await User.create({
      name: 'Unrelated Stu',
      email: `is-stu2-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'student',
    });
    createdIds.users.push(inst1._id, inst2._id, student1._id, unrelatedStudent._id);

    const inst1Token = signToken(inst1);
    const inst2Token = signToken(inst2);

    const course1 = await Course.create({
      title: `IS Course 1 ${ts}`,
      description: 'Course 1',
      instructor: inst1._id,
      status: 'published',
    });
    const course2 = await Course.create({
      title: `IS Course 2 ${ts}`,
      description: 'Course 2',
      instructor: inst2._id,
      status: 'published',
    });
    createdIds.courses.push(course1._id, course2._id);

    await Enrollment.create({ student: student1._id, course: course1._id, status: 'active' });
    await Enrollment.create({ student: unrelatedStudent._id, course: course2._id, status: 'active' });

    const qId = new mongoose.Types.ObjectId();
    const quiz1 = await Quiz.create({
      course: course1._id,
      title: `IS Quiz ${ts}`,
      customQuizId: `ISQUIZ${ts}`,
      questions: [qId],
      durationMinutes: 15,
      totalMarks: 10,
      passingMarks: 5,
      status: 'published',
      createdBy: inst1._id,
    });
    createdIds.quizzes.push(quiz1._id);

    const attempt1 = await Attempt.create({
      quiz: quiz1._id,
      student: student1._id,
      course: course1._id,
      attemptNumber: 1,
      status: 'submitted',
      reviewStatus: 'pending_review',
      totalMarks: 10,
      score: 0,
      percentage: 0,
      submittedAt: new Date(),
      questionSnapshots: [
        {
          questionId: qId,
          question: qId,
          questionText: 'Explain closures in JS.',
          questionType: 'short_answer',
          correctAnswer: 'A function with its lexical scope.',
          marks: 10,
        },
      ],
    });
    createdIds.attempts.push(attempt1._id);

    const answer1 = await Answer.create({
      attempt: attempt1._id,
      question: qId,
      student: student1._id,
      answer: 'Function bundled with lexical environment.',
      marksAwarded: 0,
      gradedBy: 'instructor',
    });
    createdIds.answers.push(answer1._id);

    // 1. Instructor views own students
    const listRes = await fetch(`${baseUrl}/instructor/students`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.ok(listBody.students.some((s) => s.studentId === student1._id.toString()));
    console.log('1. Instructor views enrolled students (200): PASS');

    // 2. Instructor cannot view another instructor's course students
    const crossCourseRes = await fetch(`${baseUrl}/instructor/students?courseId=${course2._id}`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(crossCourseRes.status, 403);
    console.log('2. Cross-instructor course filter blocked (403): PASS');

    // 3. Instructor cannot access unrelated student profile
    const unauthStuRes = await fetch(`${baseUrl}/instructor/students/${unrelatedStudent._id}`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(unauthStuRes.status, 404);
    console.log('3. Unrelated student profile blocked (404): PASS');

    // 4. Instructor views student profile & attempt history
    const detailRes = await fetch(`${baseUrl}/instructor/students/${student1._id}`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.attempts.length, 1);
    console.log('4. Instructor views student profile & attempt history (200): PASS');

    // 5. Instructor views attempt details & submitted answers
    const attRes = await fetch(`${baseUrl}/instructor/attempts/${attempt1._id}`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(attRes.status, 200);
    const attBody = await attRes.json();
    assert.equal(attBody.questions[0].submittedAnswer, 'Function bundled with lexical environment.');
    console.log('5. Instructor views attempt details & submitted answers (200): PASS');

    // 6. Another instructor cannot access attempt
    const crossAttRes = await fetch(`${baseUrl}/instructor/attempts/${attempt1._id}`, {
      headers: { Authorization: `Bearer ${inst2Token}` },
    });
    assert.equal(crossAttRes.status, 403);
    console.log('6. Cross-instructor attempt access blocked (403): PASS');

    // 7. Invalid marks rejected (400)
    const badGradeRes = await fetch(
      `${baseUrl}/instructor/attempts/${attempt1._id}/answers/${answer1._id}/review`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${inst1Token}`,
        },
        body: JSON.stringify({ marksAwarded: 25, feedback: 'Too high' }),
      }
    );
    assert.equal(badGradeRes.status, 400);
    console.log('7. Invalid marks (> maxMarks) rejected (400): PASS');

    // 8. Valid written-answer grading persists & preserves submittedAnswer
    const gradeRes = await fetch(
      `${baseUrl}/instructor/attempts/${attempt1._id}/answers/${answer1._id}/review`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${inst1Token}`,
        },
        body: JSON.stringify({ marksAwarded: 8, feedback: 'Good explanation' }),
      }
    );
    assert.equal(gradeRes.status, 200);

    const verifyRes = await fetch(`${baseUrl}/instructor/attempts/${attempt1._id}`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    const verifyBody = await verifyRes.json();
    assert.equal(verifyBody.questions[0].marksAwarded, 8);
    assert.equal(verifyBody.questions[0].submittedAnswer, 'Function bundled with lexical environment.');
    assert.equal(verifyBody.attempt.marksObtained, 8);
    console.log('8. Written-answer grading persists & preserves student answer: PASS');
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
  console.error('Instructor students test FAILED:', err);
  process.exit(1);
});
