import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import Material from '../src/models/Material.js';
import Question from '../src/models/Question.js';
import Quiz from '../src/models/Quiz.js';
import Attempt from '../src/models/Attempt.js';
import Answer from '../src/models/Answer.js';
import AttemptEvent from '../src/models/AttemptEvent.js';
import Progress from '../src/models/Progress.js';

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  const createdCourseIds = [];
  const createdMaterialIds = [];
  const createdQuizIds = [];
  const createdEnrollmentIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const base = `http://127.0.0.1:${httpServer.address().port}/api/v1`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst1', email: `p11-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst2', email: `p11-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const stu1 = await User.create({ name: 'Stu1', email: `p11-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    const stu2 = await User.create({ name: 'Stu2', email: `p11-stu2-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, stu1.email, stu2.email);

    const inst1Token = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const inst2Token = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stu1Token = jwt.sign({ sub: stu1._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });
    const stu2Token = jwt.sign({ sub: stu2._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const course = await Course.create({ title: `P11 C ${tag}`, description: 'C', instructor: inst1._id, status: 'published' });
    createdCourseIds.push(course._id);

    const enr1 = await Enrollment.create({ student: stu1._id, course: course._id });
    createdEnrollmentIds.push(enr1._id);

    const mat = await Material.create({
      course: course._id,
      uploadedBy: inst1._id,
      originalFileName: 'm.pdf',
      storedFileName: `p11-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 100,
      storagePath: `/tmp/p11-${tag}.pdf`,
      processingStatus: 'completed',
    });
    createdMaterialIds.push(mat._id);

    const qShort = await Question.create({
      course: course._id,
      material: mat._id,
      createdBy: inst1._id,
      questionText: `Explain AI ${tag}`,
      questionType: 'short_answer',
      difficulty: 'medium',
      correctAnswer: 'Artificial intelligence simulates human intelligence.',
      validationStatus: 'supported',
      approvalStatus: 'approved',
    });

    const quiz = await Quiz.create({
      course: course._id,
      title: `P11 Quiz ${tag}`,
      questions: [qShort._id],
      durationMinutes: 15,
      totalMarks: 10,
      passingMarks: 5,
      maxAttempts: 2,
      status: 'published',
      createdBy: inst1._id,
    });
    createdQuizIds.push(quiz._id);

    // Start, save short_answer, and submit
    const startRes = await fetch(`${base}/quizzes/${quiz._id}/attempts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stu1Token}` },
    });
    const attempt = (await startRes.json()).attempt;

    await fetch(`${base}/attempts/${attempt.id}/answers`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stu1Token}` },
      body: JSON.stringify({ answers: [{ questionId: qShort._id.toString(), answer: 'AI is smart software.' }] }),
    });

    const subRes = await fetch(`${base}/attempts/${attempt.id}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stu1Token}` },
    });
    const subBody = (await subRes.json()).attempt;
    assert.equal(subBody.status, 'submitted');

    // 1. Student results & detail (no correctAnswer, pending_review reflected)
    const resList = await fetch(`${base}/results`, { headers: { Authorization: `Bearer ${stu1Token}` } });
    assert.equal(resList.status, 200);
    const resListBody = await resList.json();
    assert.equal(resListBody.results[0].reviewStatus, 'pending_review');

    const resDetail = await fetch(`${base}/results/${attempt.id}`, { headers: { Authorization: `Bearer ${stu1Token}` } });
    assert.equal(resDetail.status, 200);
    const detailBody = await resDetail.json();
    assert.equal(detailBody.result.questions[0].correctAnswer, undefined);

    // Student 2 blocked from Student 1's result (403)
    const otherRes = await fetch(`${base}/results/${attempt.id}`, { headers: { Authorization: `Bearer ${stu2Token}` } });
    assert.equal(otherRes.status, 403);
    console.log('1. Student results, detail (no answer key), & cross-student block (403): PASS');

    // 2. Quiz history for student & instructor
    const stuHist = await fetch(`${base}/quizzes/${quiz._id}/history`, { headers: { Authorization: `Bearer ${stu1Token}` } });
    assert.equal(stuHist.status, 200);
    assert.equal((await stuHist.json()).history.length, 1);

    const stu2Hist = await fetch(`${base}/quizzes/${quiz._id}/history`, { headers: { Authorization: `Bearer ${stu2Token}` } });
    assert.equal(stu2Hist.status, 200);
    assert.equal((await stu2Hist.json()).history.length, 0);

    const inst1Hist = await fetch(`${base}/quizzes/${quiz._id}/history`, { headers: { Authorization: `Bearer ${inst1Token}` } });
    assert.equal(inst1Hist.status, 200);
    assert.equal((await inst1Hist.json()).history.length, 1);

    const inst2Hist = await fetch(`${base}/quizzes/${quiz._id}/history`, { headers: { Authorization: `Bearer ${inst2Token}` } });
    assert.equal(inst2Hist.status, 403);
    console.log('2. Quiz history isolation (student & instructor): PASS');

    // 3. Instructor pending review & manual grading
    const pendRes = await fetch(`${base}/instructor/attempts/pending-review`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(pendRes.status, 200);
    assert.ok((await pendRes.json()).attempts.some((a) => a.attemptId === attempt.id));

    const ansDoc = await Answer.findOne({ attempt: attempt.id, question: qShort._id });

    // Exceeding maxMarks rejected (400)
    const overMarks = await fetch(`${base}/instructor/attempts/${attempt.id}/answers/${ansDoc._id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${inst1Token}` },
      body: JSON.stringify({ marksAwarded: 15 }),
    });
    assert.equal(overMarks.status, 400);

    // Other instructor blocked (403)
    const otherRev = await fetch(`${base}/instructor/attempts/${attempt.id}/answers/${ansDoc._id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${inst2Token}` },
      body: JSON.stringify({ marksAwarded: 8 }),
    });
    assert.equal(otherRev.status, 403);

    // Concurrent review of the same answer: one 200, one 409
    const [rev1, rev2] = await Promise.all([
      fetch(`${base}/instructor/attempts/${attempt.id}/answers/${ansDoc._id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${inst1Token}` },
        body: JSON.stringify({ marksAwarded: 8, feedback: 'Good explanation' }),
      }),
      fetch(`${base}/instructor/attempts/${attempt.id}/answers/${ansDoc._id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${inst1Token}` },
        body: JSON.stringify({ marksAwarded: 9, feedback: 'Duplicate' }),
      }),
    ]);
    assert.deepEqual([rev1.status, rev2.status].sort(), [200, 409]);
    const okRev = rev1.status === 200 ? rev1 : rev2;
    const revBody = await okRev.json();
    assert.equal(revBody.score, 8);
    assert.equal(revBody.percentage, 80);
    assert.equal(revBody.passed, true);
    assert.equal(revBody.reviewStatus, 'reviewed');

    // Repeated review blocked (409)
    const dupRev = await fetch(`${base}/instructor/attempts/${attempt.id}/answers/${ansDoc._id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${inst1Token}` },
      body: JSON.stringify({ marksAwarded: 9 }),
    });
    assert.equal(dupRev.status, 409);
    console.log('3. Instructor manual review, score recalculation, & duplicate review block (409): PASS');

    // 4. Student course progress
    const progRes = await fetch(`${base}/progress`, { headers: { Authorization: `Bearer ${stu1Token}` } });
    assert.equal(progRes.status, 200);
    const progBody = await progRes.json();
    assert.equal(progBody.progress.length, 1);
    assert.equal(progBody.progress[0].completedQuizzes, 1);
    assert.equal(progBody.progress[0].totalQuizzes, 1);
    assert.equal(progBody.progress[0].averageScore, 80);
    console.log('4. Student course progress & averageScore: PASS');
  } finally {
    if (mongoose.connection.readyState === 1) {
      const attempts = await Attempt.find({ quiz: { $in: createdQuizIds } }).select('_id');
      const attIds = attempts.map((a) => a._id);
      await Promise.all([
        Progress.deleteMany({ course: { $in: createdCourseIds } }),
        AttemptEvent.deleteMany({ attempt: { $in: attIds } }),
        Answer.deleteMany({ attempt: { $in: attIds } }),
        Attempt.deleteMany({ _id: { $in: attIds } }),
        Quiz.deleteMany({ _id: { $in: createdQuizIds } }),
        Question.deleteMany({ course: { $in: createdCourseIds } }),
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Enrollment.deleteMany({ _id: { $in: createdEnrollmentIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 11 test records');
    }
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

run().catch((err) => {
  console.error('Phase 11 test FAILED:', err);
  process.exit(1);
});
