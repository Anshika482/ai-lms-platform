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

    const custom4Word = `  java   basics  final  ${ts} `;
    const custom5Word = `python programming unit test ${ts}`;

    // 0a. Reject < 4 words
    const shortIdRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Short ID Quiz ${ts}`,
        customQuizId: 'TOO SHORT ID',
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    assert.equal(shortIdRes.status, 400);
    console.log('0a. Custom Quiz ID < 4 words rejected (400): PASS');

    // 0b. Reject > 5 words
    const longIdRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Long ID Quiz ${ts}`,
        customQuizId: 'ONE TWO THREE FOUR FIVE SIX',
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    assert.equal(longIdRes.status, 400);
    console.log('0b. Custom Quiz ID > 5 words rejected (400): PASS');

    // 1. Instructor creates a quiz with 4-word lowercase/spaced ID (normalized to uppercase)
    const createRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Discovery Quiz ${ts}`,
        customQuizId: custom4Word,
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
    assert.equal(createBody.quiz?.customQuizId, `JAVA BASICS FINAL ${ts}`);
    createdIds.quizzes.push(quizId);
    console.log('1. Instructor creates quiz with normalized 4-word customQuizId: PASS');

    // 1b. Duplicate customQuizId rejected (409)
    const dupRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Dup Quiz ${ts}`,
        customQuizId: `java basics final ${ts}`,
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

    // 1c. 5-word customQuizId succeeds (201)
    const fiveWordRes = await fetch(`${baseUrl}/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({
        title: `Five Word Quiz ${ts}`,
        customQuizId: custom5Word,
        courseId: course._id.toString(),
        questionIds: [question._id.toString()],
        durationMinutes: 15,
        totalMarks: 5,
        passingMarks: 3,
        maxAttempts: 1,
      }),
    });
    assert.equal(fiveWordRes.status, 201);
    const fiveWordBody = await fiveWordRes.json();
    createdIds.quizzes.push(fiveWordBody.quiz.id);
    console.log('1c. Instructor creates quiz with 5-word customQuizId (201): PASS');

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
