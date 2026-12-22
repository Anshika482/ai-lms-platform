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
import Question from '../src/models/Question.js';
import Quiz from '../src/models/Quiz.js';
import Attempt from '../src/models/Attempt.js';

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: '1h' });

const run = async () => {
  await mongoose.connect(env.mongodbUri);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const ts = Date.now();
  const createdIds = { users: [], courses: [], questions: [], quizzes: [] };

  try {
    const pwHash = await bcrypt.hash('Password123!', 10);
    const instructor = await User.create({
      name: 'Quiz Inst',
      email: `quiz-inst-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
    });
    const enrolledStudent = await User.create({
      name: 'Enrolled Stu',
      email: `quiz-stu1-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'student',
    });
    const otherStudent = await User.create({
      name: 'Other Stu',
      email: `quiz-stu2-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'student',
    });
    createdIds.users.push(instructor._id, enrolledStudent._id, otherStudent._id);

    const instToken = signToken(instructor);
    const stuToken = signToken(enrolledStudent);
    const otherToken = signToken(otherStudent);

    const course = await Course.create({
      title: `Quiz Course ${ts}`,
      description: 'Test course for quiz discovery',
      instructor: instructor._id,
      status: 'published',
    });
    createdIds.courses.push(course._id);

    await Enrollment.create({
      student: enrolledStudent._id,
      course: course._id,
      status: 'active',
    });

    const question = await Question.create({
      course: course._id,
      material: new mongoose.Types.ObjectId(),
      createdBy: instructor._id,
      questionText: 'What is 2 + 2?',
      questionType: 'mcq',
      options: ['3', '4'],
      correctAnswer: '4',
      explanation: '2 + 2 = 4',
      difficulty: 'easy',
      marks: 5,
      validationStatus: 'supported',
      approvalStatus: 'approved',
    });
    createdIds.questions.push(question._id);

    const customSingle1 = `  java${ts} `;
    const customSingle2 = `PYTHON${ts}`;

    // 0a. Reject multi-word ID (spaces between words)
    const multiWordRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Multi Word Quiz ${ts}`,
        customQuizId: 'JAVA BASICS',
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    assert.equal(multiWordRes.status, 400);
    console.log('0a. Multi-word Custom Quiz ID (JAVA BASICS) rejected (400): PASS');

    // 0b. Reject empty ID
    const emptyIdRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Empty ID Quiz ${ts}`,
        customQuizId: '   ',
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    assert.equal(emptyIdRes.status, 400);
    console.log('0b. Empty Custom Quiz ID rejected (400): PASS');

    // 1. Instructor creates a quiz with single-word lowercase/padded ID (normalized to uppercase)
    const createRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Discovery Quiz ${ts}`,
        customQuizId: customSingle1,
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    const createBody = await createRes.json();
    if (createRes.status !== 201) console.error('Create quiz error:', createBody);
    assert.equal(createRes.status, 201);
    const quizId = createBody.quiz?.id;
    assert.ok(mongoose.Types.ObjectId.isValid(quizId), 'Created quiz must have valid MongoDB ID');
    assert.equal(createBody.quiz?.customQuizId, `JAVA${ts}`);
    createdIds.quizzes.push(quizId);
    console.log('1. Instructor creates quiz with normalized single-word customQuizId: PASS');

    // 1b. Duplicate customQuizId rejected (409)
    const dupRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Dup Quiz ${ts}`,
        customQuizId: `JAVA${ts}`,
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    assert.equal(dupRes.status, 409);
    console.log('1b. Duplicate customQuizId rejected (409): PASS');

    // 1c. Second single-word customQuizId succeeds (201)
    const secondRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Second Word Quiz ${ts}`,
        customQuizId: customSingle2,
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    assert.equal(secondRes.status, 201);
    const secondBody = await secondRes.json();
    createdIds.quizzes.push(secondBody.quiz.id);
    console.log('1c. Instructor creates quiz with second single-word customQuizId (201): PASS');

    // 2. Unpublished quiz does not appear for enrolled student
    const draftListRes = await fetch(`${baseUrl}/quizzes/student`, {
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    assert.equal(draftListRes.status, 200);
    const draftListBody = await draftListRes.json();
    assert.equal(draftListBody.quizzes.some((q) => q.id === quizId), false);
    console.log('2. Unpublished quiz hidden from enrolled student: PASS');

    // 3. Instructor publishes quiz
    const pubRes = await fetch(`${baseUrl}/quizzes/${quizId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${instToken}` },
    });
    assert.equal(pubRes.status, 200);
    console.log('3. Instructor publishes quiz (200): PASS');

    // 4. Published quiz appears for enrolled student
    const pubListRes = await fetch(`${baseUrl}/quizzes/student`, {
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    assert.equal(pubListRes.status, 200);
    const pubListBody = await pubListRes.json();
    const found = pubListBody.quizzes.find((q) => q.id === quizId);
    assert.ok(found, 'Published quiz must appear for enrolled student');
    assert.equal(found.availabilityStatus, 'available');
    console.log('4. Published quiz appears for enrolled student: PASS');

    // 5. Unrelated student does not see quiz & cannot start attempt
    const otherListRes = await fetch(`${baseUrl}/quizzes/student`, {
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    const otherListBody = await otherListRes.json();
    assert.equal(otherListBody.quizzes.some((q) => q.id === quizId), false);

    const unauthAttemptRes = await fetch(`${baseUrl}/quizzes/${quizId}/attempts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert.equal(unauthAttemptRes.status, 403);
    console.log('5. Unrelated student cannot see or attempt quiz (403): PASS');

    // 6. Enrolled student starts attempt
    const startRes = await fetch(`${baseUrl}/quizzes/${quizId}/attempts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    assert.equal(startRes.status, 201);
    const startBody = await startRes.json();
    assert.ok(startBody.attempt?.id);
    console.log('6. Enrolled student starts quiz attempt (201): PASS');

    // 7. Student with completed enrollment cannot start a quiz attempt (403)
    await Enrollment.create({
      student: otherStudent._id,
      course: course._id,
      status: 'completed',
    });
    const completedAttemptRes = await fetch(`${baseUrl}/quizzes/${quizId}/attempts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert.equal(completedAttemptRes.status, 403);
    console.log('7. Student with completed enrollment rejected (403): PASS');
  } finally {
    await Attempt.deleteMany({ quizId: { $in: createdIds.quizzes } });
    await Quiz.deleteMany({ _id: { $in: createdIds.quizzes } });
    await Question.deleteMany({ _id: { $in: createdIds.questions } });
    await Enrollment.deleteMany({ course: { $in: createdIds.courses } });
    await Course.deleteMany({ _id: { $in: createdIds.courses } });
    await User.deleteMany({ _id: { $in: createdIds.users } });
    server.close();
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error('Quiz discovery test FAILED:', err);
  process.exit(1);
});
