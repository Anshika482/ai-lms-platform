import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Material from '../src/models/Material.js';
import Question from '../src/models/Question.js';
import Quiz from '../src/models/Quiz.js';
import Attempt from '../src/models/Attempt.js';

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  const createdCourseIds = [];
  const createdMaterialIds = [];
  const createdQuizIds = [];
  const createdAttemptIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/quizzes`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst 1', email: `p9-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst 2', email: `p9-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const student = await User.create({ name: 'Stu 1', email: `p9-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, student.email);

    const token1 = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const token2 = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stuToken = jwt.sign({ sub: student._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const course1 = await Course.create({ title: `P9 C1 ${tag}`, description: 'C1', instructor: inst1._id, status: 'published' });
    const course2 = await Course.create({ title: `P9 C2 ${tag}`, description: 'C2', instructor: inst2._id, status: 'published' });
    createdCourseIds.push(course1._id, course2._id);

    const mat1 = await Material.create({
      course: course1._id,
      uploadedBy: inst1._id,
      originalFileName: 'm1.pdf',
      storedFileName: `p9-m1-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 100,
      storagePath: `/tmp/p9-m1-${tag}.pdf`,
      processingStatus: 'completed',
    });
    createdMaterialIds.push(mat1._id);

    const qApproved = await Question.create({
      course: course1._id,
      material: mat1._id,
      createdBy: inst1._id,
      questionText: `Approved Q ${tag}`,
      questionType: 'true_false',
      difficulty: 'easy',
      correctAnswer: true,
      validationStatus: 'supported',
      approvalStatus: 'approved',
    });
    const qPending = await Question.create({
      course: course1._id,
      material: mat1._id,
      createdBy: inst1._id,
      questionText: `Pending Q ${tag}`,
      questionType: 'true_false',
      difficulty: 'easy',
      correctAnswer: false,
      validationStatus: 'pending',
      approvalStatus: 'pending',
    });
    const qRejected = await Question.create({
      course: course1._id,
      material: mat1._id,
      createdBy: inst1._id,
      questionText: `Rejected Q ${tag}`,
      questionType: 'true_false',
      difficulty: 'easy',
      correctAnswer: true,
      validationStatus: 'supported',
      approvalStatus: 'rejected',
    });
    const qOtherCourse = await Question.create({
      course: course2._id,
      material: mat1._id,
      createdBy: inst2._id,
      questionText: `Other Course Q ${tag}`,
      questionType: 'true_false',
      difficulty: 'easy',
      correctAnswer: true,
      validationStatus: 'supported',
      approvalStatus: 'approved',
    });

    // 1. Instructor creates a draft quiz (201)
    const createRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        title: `Quiz 1 ${tag}`,
        description: 'Test quiz',
        courseId: course1._id.toString(),
        questionIds: [qApproved._id.toString()],
        durationMinutes: 30,
        totalMarks: 10,
        passingMarks: 5,
      }),
    });
    assert.equal(createRes.status, 201);
    const quiz1 = (await createRes.json()).quiz;
    createdQuizIds.push(quiz1.id);
    assert.equal(quiz1.status, 'draft');
    console.log('1. Instructor creates draft quiz (201): PASS');

    // 2 & 3. Student (403) and non-owner instructor (403) cannot create
    const stuCreate = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({
        title: 'Stu Quiz',
        courseId: course1._id.toString(),
        questionIds: [qApproved._id.toString()],
        durationMinutes: 10,
        totalMarks: 10,
      }),
    });
    assert.equal(stuCreate.status, 403);
    const otherCreate = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
      body: JSON.stringify({
        title: 'Other Quiz',
        courseId: course1._id.toString(),
        questionIds: [qApproved._id.toString()],
        durationMinutes: 10,
        totalMarks: 10,
      }),
    });
    assert.equal(otherCreate.status, 403);
    console.log('2. Student & non-owner instructor blocked from creating (403): PASS');

    // 4-11. Validation rejections (other course, pending, rejected, duplicate, empty, passing > total, invalid dates)
    const invalidPayloads = [
      { title: 'Bad1', courseId: course1._id.toString(), questionIds: [qOtherCourse._id.toString()], durationMinutes: 10, totalMarks: 10 },
      { title: 'Bad2', courseId: course1._id.toString(), questionIds: [qPending._id.toString()], durationMinutes: 10, totalMarks: 10 },
      { title: 'Bad3', courseId: course1._id.toString(), questionIds: [qRejected._id.toString()], durationMinutes: 10, totalMarks: 10 },
      { title: 'Bad4', courseId: course1._id.toString(), questionIds: [qApproved._id.toString(), qApproved._id.toString()], durationMinutes: 10, totalMarks: 10 },
      { title: 'Bad5', courseId: course1._id.toString(), questionIds: [], durationMinutes: 10, totalMarks: 10 },
      { title: 'Bad6', courseId: course1._id.toString(), questionIds: [qApproved._id.toString()], durationMinutes: 10, totalMarks: 10, passingMarks: 15 },
      { title: 'Bad7', courseId: course1._id.toString(), questionIds: [qApproved._id.toString()], durationMinutes: 10, totalMarks: 10, startAt: '2026-12-25T00:00:00Z', endAt: '2026-12-20T00:00:00Z' },
    ];
    for (const payload of invalidPayloads) {
      const r = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
        body: JSON.stringify(payload),
      });
      assert.equal(r.status, 400);
    }
    console.log('3. Invalid questions, duplicates, empty list, marks, and dates rejected (400): PASS');

    // 12, 13, 18, 21. List, detail, pagination, no correctAnswer exposed
    const listRes = await fetch(`${baseUrl}/instructor?courseId=${course1._id}&page=1&limit=5`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(listRes.status, 200);
    assert.equal((await listRes.json()).pagination.total, 1);

    const detailRes = await fetch(`${baseUrl}/${quiz1.id}`, { headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.quiz.questions[0].correctAnswer, undefined);

    const otherDetail = await fetch(`${baseUrl}/${quiz1.id}`, { headers: { Authorization: `Bearer ${token2}` } });
    assert.equal(otherDetail.status, 403);
    console.log('4. List/pagination (200), detail omits correctAnswer, other instructor blocked (403): PASS');

    // 14 & 15. Update & publish
    const updRes = await fetch(`${baseUrl}/${quiz1.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ title: `Quiz 1 Updated ${tag}` }),
    });
    assert.equal(updRes.status, 200);

    const pubRes = await fetch(`${baseUrl}/${quiz1.id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(pubRes.status, 200);
    assert.equal((await pubRes.json()).quiz.status, 'published');
    console.log('5. Update (200) & publish (200): PASS');

    // 19. Quiz with attempts cannot be deleted (409), unpublish/archive preserve attempts
    const att = await Attempt.create({ quiz: quiz1.id, student: student._id });
    createdAttemptIds.push(att._id);

    const unpubRes = await fetch(`${baseUrl}/${quiz1.id}/unpublish`, { method: 'PATCH', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(unpubRes.status, 200);
    const attAfterUnpub = await Attempt.findById(att._id);
    assert.equal(attAfterUnpub.status, 'in_progress');
    assert.equal(attAfterUnpub.quiz.toString(), quiz1.id);

    const delWithAttempt = await fetch(`${baseUrl}/${quiz1.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(delWithAttempt.status, 409);

    const editWithAttempt = await fetch(`${baseUrl}/${quiz1.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ passingMarks: 8, shuffleQuestions: true }),
    });
    assert.equal(editWithAttempt.status, 409);

    const archRes = await fetch(`${baseUrl}/${quiz1.id}/archive`, { method: 'PATCH', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(archRes.status, 200);
    assert.equal((await archRes.json()).quiz.status, 'archived');
    const attAfterArch = await Attempt.findById(att._id);
    assert.equal(attAfterArch.quiz.toString(), quiz1.id);

    const pubArchived = await fetch(`${baseUrl}/${quiz1.id}/publish`, { method: 'PATCH', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(pubArchived.status, 409);
    console.log('6. Unpublish/archive preserve attempts, delete/unsafe-edit blocked (409), publish-archived blocked (409): PASS');
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Attempt.deleteMany({ _id: { $in: createdAttemptIds } }),
        Quiz.deleteMany({ _id: { $in: createdQuizIds } }),
        Question.deleteMany({ course: { $in: createdCourseIds } }),
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 9 test records');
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
  console.error('Phase 9 test FAILED:', err);
  process.exit(1);
});
