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
import GenerationJob from '../src/models/GenerationJob.js';

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  const createdCourseIds = [];
  const createdMaterialIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/generation`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst 1', email: `p7-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst 2', email: `p7-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const student = await User.create({ name: 'Stu 1', email: `p7-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, student.email);

    const token1 = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const token2 = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stuToken = jwt.sign({ sub: student._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const course1 = await Course.create({ title: `P7 Course 1 ${tag}`, description: 'C1', instructor: inst1._id, status: 'published' });
    const course2 = await Course.create({ title: `P7 Course 2 ${tag}`, description: 'C2', instructor: inst2._id, status: 'published' });
    createdCourseIds.push(course1._id, course2._id);

    const matCompleted = await Material.create({
      course: course1._id,
      uploadedBy: inst1._id,
      originalFileName: 'notes.pdf',
      storedFileName: `p7-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 1024,
      storagePath: `/tmp/p7-${tag}.pdf`,
      processingStatus: 'completed',
    });
    const matUnprocessed = await Material.create({
      course: course1._id,
      uploadedBy: inst1._id,
      originalFileName: 'raw.pdf',
      storedFileName: `p7-raw-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 1024,
      storagePath: `/tmp/p7-raw-${tag}.pdf`,
      processingStatus: 'uploaded',
    });
    const matNoChunks = await Material.create({
      course: course1._id,
      uploadedBy: inst1._id,
      originalFileName: 'empty.pdf',
      storedFileName: `p7-empty-${tag}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 1024,
      storagePath: `/tmp/p7-empty-${tag}.pdf`,
      processingStatus: 'completed',
    });
    createdMaterialIds.push(matCompleted._id, matUnprocessed._id, matNoChunks._id);

    const chunk = await Chunk.create({
      material: matCompleted._id,
      course: course1._id,
      chunkIndex: 0,
      text: 'Photosynthesis converts light energy into chemical energy in plants.',
      sourceType: 'pdf',
      pageNumber: 1,
    });

    // Mock Gemini generator for deterministic integration testing
    app.locals.aiGenerateFn = async () =>
      JSON.stringify({
        questions: [
          {
            questionText: 'What does photosynthesis convert light energy into?',
            options: ['Chemical energy', 'Kinetic energy', 'Nuclear energy', 'Thermal energy'],
            correctAnswer: 'Chemical energy',
            explanation: 'Plants convert light energy into chemical energy.',
            sourceChunkId: chunk._id.toString(),
          },
        ],
      });

    // 1. Instructor generates questions from processed material
    const genRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(genRes.status, 201);
    const genBody = await genRes.json();
    assert.equal(genBody.status, 'completed');
    assert.equal(genBody.generatedCount, 1);
    assert.equal(genBody.questions[0].correctAnswer, undefined);
    assert.equal(genBody.questions[0].validationStatus, 'pending');
    assert.equal(genBody.questions[0].approvalStatus, 'pending');
    console.log('1. Instructor generates questions (201) & omits correctAnswer: PASS');

    // 2. Student cannot generate questions (403)
    const stuRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(stuRes.status, 403);
    console.log('2. Student cannot generate questions (403): PASS');

    // 3. Non-owner instructor cannot generate questions (403)
    const otherRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(otherRes.status, 403);
    console.log('3. Non-owner instructor cannot generate questions (403): PASS');

    // 4. Material must belong to specified course (404)
    const mismatchRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
      body: JSON.stringify({
        courseId: course2._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(mismatchRes.status, 404);
    console.log('4. Material-course mismatch rejected (404): PASS');

    // 5. Unprocessed material rejected (400)
    const unprocRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matUnprocessed._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(unprocRes.status, 400);
    console.log('5. Unprocessed material rejected (400): PASS');

    // 6. Material without chunks rejected (400)
    const noChunkRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matNoChunks._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(noChunkRes.status, 400);
    console.log('6. Material without chunks rejected (400): PASS');

    // 7. Question count below minimum (0) & above maximum (21) rejected (400)
    const lowCount = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 0,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(lowCount.status, 400);
    const highCount = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 21,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(highCount.status, 400);
    console.log('7. Question count bounds (<1 and >20) rejected (400): PASS');

    // 8. Invalid difficulty and questionType rejected (400)
    const badDiff = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'extreme',
        questionType: 'mcq',
      }),
    });
    assert.equal(badDiff.status, 400);
    const badType = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'essay',
      }),
    });
    assert.equal(badType.status, 400);
    console.log('8. Invalid difficulty and questionType rejected (400): PASS');

    // 9. Malformed Gemini JSON handled (502) & job marked failed
    const beforeCount = await Question.countDocuments({ course: course1._id });
    app.locals.aiGenerateFn = async () => 'NOT VALID JSON {{{';
    const malRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(malRes.status, 502);
    const malBody = await malRes.json();
    const malJob = await GenerationJob.findById(malBody.jobId);
    assert.equal(malJob.status, 'failed');
    assert.equal(await Question.countDocuments({ course: course1._id }), beforeCount);
    console.log('9. Malformed Gemini JSON handled (502), job failed, no partial questions: PASS');

    // 10. Missing question fields rejected (502)
    app.locals.aiGenerateFn = async () => JSON.stringify({ questions: [{ questionText: 'No answer' }] });
    const missRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(missRes.status, 502);
    assert.equal(await Question.countDocuments({ course: course1._id }), beforeCount);
    console.log('10. Missing question fields rejected (502), no partial questions: PASS');

    // 11. Gemini failure updates GenerationJob to failed & never exposes API key
    app.locals.aiGenerateFn = async () => {
      throw new Error('Provider timeout');
    };
    const failRes = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        courseId: course1._id.toString(),
        materialId: matCompleted._id.toString(),
        questionCount: 1,
        difficulty: 'easy',
        questionType: 'mcq',
      }),
    });
    assert.equal(failRes.status, 502);
    const failBody = await failRes.json();
    const failJob = await GenerationJob.findById(failBody.jobId);
    assert.equal(failJob.status, 'failed');
    assert.ok(!JSON.stringify(failBody).includes(env.geminiApiKey || 'AIza'));
    console.log('11. Gemini failure updates GenerationJob to failed & omits API key: PASS');
  } finally {
    delete app.locals.aiGenerateFn;
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        GenerationJob.deleteMany({ course: { $in: createdCourseIds } }),
        Question.deleteMany({ course: { $in: createdCourseIds } }),
        Chunk.deleteMany({ material: { $in: createdMaterialIds } }),
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 7 test records');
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
  console.error('Phase 7 test FAILED:', err);
  process.exit(1);
});
