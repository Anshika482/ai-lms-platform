import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Material from '../src/models/Material.js';
import Chunk from '../src/models/Chunk.js';
import Question from '../src/models/Question.js';
import Quiz from '../src/models/Quiz.js';
import {
  validateQuestionContent,
  verifyQuestionSource,
  checkDuplicateQuestion,
} from '../src/services/validatorService.js';

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  const createdCourseIds = [];
  const createdMaterialIds = [];
  const createdQuizIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/questions`;

    // Unit-level validatorService checks (1-7)
    assert.equal(
      validateQuestionContent({
        questionText: 'What is 2+2?',
        questionType: 'mcq',
        difficulty: 'easy',
        options: ['3', '4'],
        correctAnswer: '4',
        explanation: '2+2=4',
      }).valid,
      true
    );
    assert.equal(
      validateQuestionContent({
        questionText: 'Dup?',
        questionType: 'mcq',
        difficulty: 'easy',
        options: ['A', 'a'],
        correctAnswer: 'A',
      }).valid,
      false
    );
    assert.equal(
      validateQuestionContent({
        questionText: 'Bad ans?',
        questionType: 'mcq',
        difficulty: 'easy',
        options: ['A', 'B'],
        correctAnswer: 'C',
      }).valid,
      false
    );
    assert.equal(
      validateQuestionContent({
        questionText: 'TF?',
        questionType: 'true_false',
        difficulty: 'easy',
        correctAnswer: 'yes',
      }).valid,
      false
    );
    assert.equal(
      validateQuestionContent({
        questionText: 'SA?',
        questionType: 'short_answer',
        difficulty: 'easy',
        correctAnswer: '   ',
      }).valid,
      false
    );
    assert.equal(
      validateQuestionContent({
        questionText: 'Diff?',
        questionType: 'short_answer',
        difficulty: 'impossible',
        correctAnswer: 'ok',
      }).valid,
      false
    );
    assert.equal(
      validateQuestionContent({
        questionText: 'Type?',
        questionType: 'essay',
        difficulty: 'easy',
        correctAnswer: 'ok',
      }).valid,
      false
    );
    console.log('1. Validator unit checks (MCQ, TF, SA, difficulty, type): PASS');

    // Setup isolated users, courses, materials, chunks
    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst 1', email: `p8-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst 2', email: `p8-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const student = await User.create({ name: 'Stu 1', email: `p8-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, student.email);

    const token1 = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const token2 = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stuToken = jwt.sign({ sub: student._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const course1 = await Course.create({ title: `P8 C1 ${tag}`, description: 'C1', instructor: inst1._id, status: 'published' });
    const course2 = await Course.create({ title: `P8 C2 ${tag}`, description: 'C2', instructor: inst2._id, status: 'published' });
    createdCourseIds.push(course1._id, course2._id);

    const mat1 = await Material.create({
      course: course1._id,
      uploadedBy: inst1._id,
      originalFileName: 'm1.pdf',
      storedFileName: `p8-m1-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 100,
      storagePath: `/tmp/p8-m1-${tag}.pdf`,
      processingStatus: 'completed',
    });
    const mat2 = await Material.create({
      course: course2._id,
      uploadedBy: inst2._id,
      originalFileName: 'm2.pdf',
      storedFileName: `p8-m2-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 100,
      storagePath: `/tmp/p8-m2-${tag}.pdf`,
      processingStatus: 'completed',
    });
    createdMaterialIds.push(mat1._id, mat2._id);

    const chunk1 = await Chunk.create({ material: mat1._id, course: course1._id, chunkIndex: 0, text: 'Chunk 1 text', sourceType: 'pdf', pageNumber: 1 });
    const chunk2 = await Chunk.create({ material: mat2._id, course: course2._id, chunkIndex: 0, text: 'Chunk 2 text', sourceType: 'pdf', pageNumber: 1 });

    // Source verification checks (8-9)
    assert.equal((await verifyQuestionSource({ courseId: course1._id, materialId: mat1._id, sourceChunkId: new mongoose.Types.ObjectId() })).valid, false);
    assert.equal((await verifyQuestionSource({ courseId: course1._id, materialId: mat1._id, sourceChunkId: chunk2._id })).valid, false);
    console.log('2. Source verification (missing & cross-material chunk rejected): PASS');

    // 11 & 12. Manual creation (instructor 201, student 403, correctAnswer omitted)
    const createRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: mat1._id.toString(),
        sourceChunkId: chunk1._id.toString(),
        questionText: `What is Phase 8 ${tag}?`,
        questionType: 'mcq',
        difficulty: 'medium',
        options: ['Validation', 'Deployment'],
        correctAnswer: 'Validation',
        explanation: 'Phase 8 is validation.',
      }),
    });
    assert.equal(createRes.status, 201);
    const q1 = (await createRes.json()).question;
    assert.equal(q1.approvalStatus, 'pending');
    assert.equal(q1.correctAnswer, undefined);

    const stuCreate = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: mat1._id.toString(),
        questionText: 'Student Q?',
        questionType: 'true_false',
        correctAnswer: true,
      }),
    });
    assert.equal(stuCreate.status, 403);
    console.log('3. Manual creation (instructor 201, student 403, correctAnswer omitted): PASS');

    // 10. Duplicate detection
    assert.equal(await checkDuplicateQuestion({ courseId: course1._id, questionText: `  what IS phase 8 ${tag}? ` }), true);
    console.log('4. Duplicate question detection in same course: PASS');

    // 13, 14, 21. List/filter/pagination & cross-instructor isolation
    const listRes = await fetch(`${baseUrl}?courseId=${course1._id}&page=1&limit=5`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.pagination.total, 1);

    const otherGet = await fetch(`${baseUrl}/${q1.id}`, { headers: { Authorization: `Bearer ${token2}` } });
    assert.equal(otherGet.status, 403);
    console.log('5. List/pagination (200) & cross-instructor isolation (403): PASS');

    // 15, 16, 17, 18. Approve, reject, invalid approval, student blocked
    const stuApprove = await fetch(`${baseUrl}/${q1.id}/approve`, { method: 'PATCH', headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuApprove.status, 403);

    const otherApprove = await fetch(`${baseUrl}/${q1.id}/approve`, { method: 'PATCH', headers: { Authorization: `Bearer ${token2}` } });
    assert.equal(otherApprove.status, 403);

    const appRes = await fetch(`${baseUrl}/${q1.id}/approve`, { method: 'PATCH', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(appRes.status, 200);
    assert.equal((await appRes.json()).question.approvalStatus, 'approved');

    // 19. Approved question cannot be edited directly (409)
    const editApproved = await fetch(`${baseUrl}/${q1.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ questionText: 'Edited' }),
    });
    assert.equal(editApproved.status, 409);

    // Invalid question cannot be approved (400)
    const badQ = await Question.create({
      course: course1._id,
      material: mat1._id,
      createdBy: inst1._id,
      questionText: 'Invalid Q?',
      questionType: 'mcq',
      difficulty: 'easy',
      options: ['OnlyOne'],
      correctAnswer: 'Missing',
    });
    const badApprove = await fetch(`${baseUrl}/${badQ._id}/approve`, { method: 'PATCH', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(badApprove.status, 400);

    const rejRes = await fetch(`${baseUrl}/${badQ._id}/reject`, { method: 'PATCH', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(rejRes.status, 200);
    assert.equal((await rejRes.json()).question.approvalStatus, 'rejected');
    console.log('6. Approve/reject workflow, approved edit block (409), invalid approve block (400): PASS');

    // 20. Question used in quiz cannot be deleted (409)
    const quiz = await Quiz.create({ course: course1._id, title: `Q ${tag}`, questions: [q1.id] });
    createdQuizIds.push(quiz._id);
    const delUsed = await fetch(`${baseUrl}/${q1.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(delUsed.status, 409);

    // 23. Invalid ObjectId returns 400
    const badId = await fetch(`${baseUrl}/not-an-id`, { headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(badId.status, 400);
    console.log('7. Quiz-used delete block (409) & invalid ObjectId (400): PASS');
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Quiz.deleteMany({ _id: { $in: createdQuizIds } }),
        Question.deleteMany({ course: { $in: createdCourseIds } }),
        Chunk.deleteMany({ material: { $in: createdMaterialIds } }),
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 8 test records');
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
  console.error('Phase 8 test FAILED:', err);
  process.exit(1);
});
