import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Material from '../src/models/Material.js';
import Chunk from '../src/models/Chunk.js';
import Question from '../src/models/Question.js';
import Quiz from '../src/models/Quiz.js';
import Attempt from '../src/models/Attempt.js';
import Answer from '../src/models/Answer.js';
import Enrollment from '../src/models/Enrollment.js';
import Progress from '../src/models/Progress.js';

const run = async () => {
  const tag = Date.now();
  const createdIds = {
    users: [],
    courses: [],
    quizzes: [],
    questions: [],
    attempts: [],
    enrollments: [],
    answers: [],
  };
  let httpServer = null;

  try {
    // 1. Connect to local MongoDB
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    console.log('1. MongoDB connection: PASS');

    // 2. Run syncIndexes()
    await Promise.all([
      User.syncIndexes(),
      Enrollment.syncIndexes(),
      Answer.syncIndexes(),
      Chunk.syncIndexes(),
      Progress.syncIndexes(),
    ]);
    console.log('2. syncIndexes() for User, Enrollment, Answer, Chunk, Progress: PASS');

    // 3. Confirm expected unique indexes exist in MongoDB
    const userIndexes = await User.collection.indexes();
    const enrollIndexes = await Enrollment.collection.indexes();
    const answerIndexes = await Answer.collection.indexes();

    assert.ok(
      userIndexes.some((idx) => idx.key?.email === 1 && idx.unique === true),
      'Missing unique index on User.email'
    );
    assert.ok(
      enrollIndexes.some((idx) => idx.key?.student === 1 && idx.key?.course === 1 && idx.unique === true),
      'Missing unique compound index on Enrollment(student, course)'
    );
    assert.ok(
      answerIndexes.some((idx) => idx.key?.attempt === 1 && idx.key?.question === 1 && idx.unique === true),
      'Missing unique compound index on Answer(attempt, question)'
    );
    console.log('3. Unique indexes verified in MongoDB: PASS');

    // Create isolated test records
    const instructor = await User.create({
      name: 'Test Instructor',
      email: `test-instructor-${tag}@example.com`,
      passwordHash: 'hashed_pw_placeholder',
      role: 'instructor',
    });
    const student = await User.create({
      name: 'Test Student',
      email: `test-student-${tag}@example.com`,
      passwordHash: 'hashed_pw_placeholder',
      role: 'student',
    });
    createdIds.users.push(instructor._id, student._id);

    const course = await Course.create({
      title: `Test Course ${tag}`,
      instructor: instructor._id,
    });
    createdIds.courses.push(course._id);

    // 4. Duplicate Enrollment test (expect E11000)
    const enrollment = await Enrollment.create({
      student: student._id,
      course: course._id,
    });
    createdIds.enrollments.push(enrollment._id);

    let enrollDupCode = null;
    try {
      await Enrollment.create({ student: student._id, course: course._id });
    } catch (err) {
      enrollDupCode = err.code;
    }
    assert.equal(enrollDupCode, 11000, `Expected E11000 for duplicate Enrollment, got ${enrollDupCode}`);
    console.log('4. Duplicate Enrollment rejected with E11000: PASS');

    // 5. Duplicate Answer test (expect E11000)
    const materialId = new mongoose.Types.ObjectId();
    const question = await Question.create({
      course: course._id,
      material: materialId,
      questionText: 'Sample test question?',
      questionType: 'true_false',
      correctAnswer: true,
    });
    createdIds.questions.push(question._id);

    const quiz = await Quiz.create({
      course: course._id,
      title: `Test Quiz ${tag}`,
      questions: [question._id],
    });
    createdIds.quizzes.push(quiz._id);

    const attempt = await Attempt.create({
      quiz: quiz._id,
      student: student._id,
    });
    createdIds.attempts.push(attempt._id);

    const answer = await Answer.create({
      attempt: attempt._id,
      question: question._id,
      answer: true,
    });
    createdIds.answers.push(answer._id);

    let answerDupCode = null;
    try {
      await Answer.create({
        attempt: attempt._id,
        question: question._id,
        answer: false,
      });
    } catch (err) {
      answerDupCode = err.code;
    }
    assert.equal(answerDupCode, 11000, `Expected E11000 for duplicate Answer, got ${answerDupCode}`);
    console.log('5. Duplicate Answer rejected with E11000: PASS');

    // 6. Verify GET /api/v1/health returns HTTP 200
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const { port } = httpServer.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
    const body = await res.json();
    assert.equal(res.status, 200, `Expected HTTP 200, got ${res.status}`);
    assert.equal(body.database, 'connected', `Expected database connected, got ${body.database}`);
    console.log('6. GET /api/v1/health returned HTTP 200 (database: connected): PASS');
  } finally {
    // Clean up only isolated test records
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Answer.deleteMany({ _id: { $in: createdIds.answers } }),
        Attempt.deleteMany({ _id: { $in: createdIds.attempts } }),
        Quiz.deleteMany({ _id: { $in: createdIds.quizzes } }),
        Question.deleteMany({ _id: { $in: createdIds.questions } }),
        Enrollment.deleteMany({ _id: { $in: createdIds.enrollments } }),
        Course.deleteMany({ _id: { $in: createdIds.courses } }),
        User.deleteMany({ _id: { $in: createdIds.users } }),
      ]);
      console.log('Cleanup: Removed isolated test records');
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
  console.error('Integration test FAILED:', err);
  process.exit(1);
});
