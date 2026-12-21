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
    await Attempt.syncIndexes();
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const base = `http://127.0.0.1:${httpServer.address().port}/api/v1`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst = await User.create({ name: 'Inst', email: `p10-inst-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const stu1 = await User.create({ name: 'Stu1', email: `p10-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    const stu2 = await User.create({ name: 'Stu2', email: `p10-stu2-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst.email, stu1.email, stu2.email);

    const stu1Token = jwt.sign({ sub: stu1._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });
    const stu2Token = jwt.sign({ sub: stu2._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const course = await Course.create({ title: `P10 C ${tag}`, description: 'C', instructor: inst._id, status: 'published' });
    createdCourseIds.push(course._id);

    const enr1 = await Enrollment.create({ student: stu1._id, course: course._id });
    createdEnrollmentIds.push(enr1._id);

    const mat = await Material.create({
      course: course._id,
      uploadedBy: inst._id,
      originalFileName: 'm.pdf',
      storedFileName: `p10-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 100,
      storagePath: `/tmp/p10-${tag}.pdf`,
      processingStatus: 'completed',
    });
    createdMaterialIds.push(mat._id);

    const q1 = await Question.create({
      course: course._id,
      material: mat._id,
      createdBy: inst._id,
      questionText: `Q1 ${tag}`,
      questionType: 'mcq',
      difficulty: 'easy',
      options: ['Paris', 'London'],
      correctAnswer: 'Paris',
      explanation: 'Capital of France',
      validationStatus: 'supported',
      approvalStatus: 'approved',
    });

    const quiz = await Quiz.create({
      course: course._id,
      title: `P10 Quiz ${tag}`,
      questions: [q1._id],
      durationMinutes: 15,
      totalMarks: 10,
      passingMarks: 5,
      maxAttempts: 1,
      status: 'published',
      createdBy: inst._id,
    });
    const draftQuiz = await Quiz.create({
      course: course._id,
      title: `P10 Draft ${tag}`,
      questions: [q1._id],
      durationMinutes: 15,
      totalMarks: 10,
      status: 'draft',
      createdBy: inst._id,
    });
    createdQuizIds.push(quiz._id, draftQuiz._id);

    // 1. Unenrolled student & unpublished quiz blocked
    const unenrolledRes = await fetch(`${base}/quizzes/${quiz._id}/attempts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stu2Token}` },
    });
    assert.equal(unenrolledRes.status, 403);

    const draftRes = await fetch(`${base}/quizzes/${draftQuiz._id}/attempts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stu1Token}` },
    });
    assert.equal(draftRes.status, 404);
    console.log('1. Unenrolled student (403) & unpublished quiz (404) blocked: PASS');

    // 2. Concurrent attempt creation with maxAttempts = 1
    const [c1, c2] = await Promise.all([
      fetch(`${base}/quizzes/${quiz._id}/attempts`, { method: 'POST', headers: { Authorization: `Bearer ${stu1Token}` } }),
      fetch(`${base}/quizzes/${quiz._id}/attempts`, { method: 'POST', headers: { Authorization: `Bearer ${stu1Token}` } }),
    ]);
    const codes = [c1.status, c2.status].sort();
    assert.deepEqual(codes, [201, 409]);
    const okRes = c1.status === 201 ? c1 : c2;
    const attempt = (await okRes.json()).attempt;
    assert.equal(attempt.questions[0].correctAnswer, undefined);
    assert.equal(attempt.questions[0].explanation, undefined);
    console.log('2. Concurrent attempt creation (201 + 409) & no answer-key leakage: PASS');

    // 3. Another student cannot access attempt (403)
    const otherGet = await fetch(`${base}/attempts/${attempt.id}`, {
      headers: { Authorization: `Bearer ${stu2Token}` },
    });
    assert.equal(otherGet.status, 403);
    console.log('3. Other student blocked from attempt (403): PASS');

    // 4. Fabricated questionId & score injection rejected (400)
    const fabRes = await fetch(`${base}/attempts/${attempt.id}/answers`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stu1Token}` },
      body: JSON.stringify({ answers: [{ questionId: new mongoose.Types.ObjectId().toString(), answer: 'Paris' }] }),
    });
    assert.equal(fabRes.status, 400);

    const injRes = await fetch(`${base}/attempts/${attempt.id}/answers`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stu1Token}` },
      body: JSON.stringify({ answers: [{ questionId: q1._id.toString(), answer: 'Paris', marksAwarded: 100 }] }),
    });
    assert.equal(injRes.status, 400);
    console.log('4. Fabricated questionId & score injection rejected (400): PASS');

    // 5. Save answer, then mutate live Question, then submit -> grades from immutable snapshot!
    const saveRes = await fetch(`${base}/attempts/${attempt.id}/answers`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stu1Token}` },
      body: JSON.stringify({ answers: [{ questionId: q1._id.toString(), answer: 'Paris' }] }),
    });
    assert.equal(saveRes.status, 200);

    await Question.updateOne({ _id: q1._id }, { $set: { correctAnswer: 'London' } });
    await Quiz.updateOne({ _id: quiz._id }, { $set: { status: 'archived' } });

    // In-progress attempt still accessible after quiz archived
    const getAfterArch = await fetch(`${base}/attempts/${attempt.id}`, {
      headers: { Authorization: `Bearer ${stu1Token}` },
    });
    assert.equal(getAfterArch.status, 200);

    const subRes = await fetch(`${base}/attempts/${attempt.id}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stu1Token}` },
    });
    assert.equal(subRes.status, 200);
    const subBody = (await subRes.json()).attempt;
    assert.equal(subBody.status, 'submitted');
    assert.equal(subBody.score, 10);
    assert.equal(subBody.passed, true);

    // Idempotent & concurrent re-submit + post-submit answer edit blocked (409)
    const [reSub1, reSub2] = await Promise.all([
      fetch(`${base}/attempts/${attempt.id}/submit`, { method: 'POST', headers: { Authorization: `Bearer ${stu1Token}` } }),
      fetch(`${base}/attempts/${attempt.id}/submit`, { method: 'POST', headers: { Authorization: `Bearer ${stu1Token}` } }),
    ]);
    assert.equal(reSub1.status, 200);
    assert.equal(reSub2.status, 200);
    assert.equal((await reSub1.json()).attempt.score, 10);
    assert.equal((await reSub2.json()).attempt.score, 10);
    const submitEvents = await AttemptEvent.countDocuments({
      attempt: attempt.id,
      eventType: { $in: ['attempt_submitted', 'attempt_auto_submitted'] },
    });
    assert.equal(submitEvents, 1);

    const postEdit = await fetch(`${base}/attempts/${attempt.id}/answers`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stu1Token}` },
      body: JSON.stringify({ answers: [{ questionId: q1._id.toString(), answer: 'London' }] }),
    });
    assert.equal(postEdit.status, 409);
    console.log('5. Immutable snapshot grading, idempotent submit, post-submit lock (409): PASS');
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
      console.log('Cleanup: Removed isolated Phase 10 test records');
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
  console.error('Phase 10 test FAILED:', err);
  process.exit(1);
});
