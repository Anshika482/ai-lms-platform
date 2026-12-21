import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import env from '../src/config/env.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import Material from '../src/models/Material.js';
import Question from '../src/models/Question.js';
import Quiz from '../src/models/Quiz.js';
import Attempt from '../src/models/Attempt.js';
import Answer from '../src/models/Answer.js';
import Progress from '../src/models/Progress.js';

const run = async () => {
  if (env.nodeEnv === 'production') {
    console.error('Refusing to run demo seed script in production.');
    process.exit(1);
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });

  const pwHash = await bcrypt.hash('DemoAccount123!', 10);

  let demoStudent = await User.findOne({ email: 'demo-student@ailms.local' });
  if (!demoStudent) {
    demoStudent = await User.create({
      name: 'Demo Student',
      email: 'demo-student@ailms.local',
      passwordHash: pwHash,
      role: 'student',
      approvalStatus: 'approved',
    });
  }

  let demoInstructor = await User.findOne({ email: 'demo-instructor@ailms.local' });
  if (!demoInstructor) {
    demoInstructor = await User.create({
      name: 'Demo Instructor',
      email: 'demo-instructor@ailms.local',
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
      department: 'Computer Science',
      institution: 'Learnova Demo Institute',
    });
  }

  let demoAdmin = await User.findOne({ email: 'demo-admin@ailms.local' });
  if (!demoAdmin) {
    demoAdmin = await User.create({
      name: 'Demo Admin',
      email: 'demo-admin@ailms.local',
      passwordHash: pwHash,
      role: 'admin',
      approvalStatus: 'approved',
    });
  }

  // Pending instructor for Demo Admin to review
  const pendingInst = await User.findOne({ email: 'demo-pending-inst@ailms.local' });
  if (!pendingInst) {
    await User.create({
      name: 'Pending Faculty',
      email: 'demo-pending-inst@ailms.local',
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'pending',
      department: 'Data Science',
      institution: 'Learnova Demo Institute',
      designation: 'Lecturer',
      qualifications: 'M.Sc. Data Science',
    });
  }

  let course = await Course.findOne({
    title: 'Foundations of AI & Machine Learning',
    instructor: demoInstructor._id,
  });
  if (!course) {
    course = await Course.create({
      title: 'Foundations of AI & Machine Learning',
      description: 'Core concepts in supervised learning, neural networks, and evaluation.',
      category: 'Artificial Intelligence',
      difficulty: 'intermediate',
      instructor: demoInstructor._id,
      status: 'published',
    });
  }

  const enr = await Enrollment.findOne({ student: demoStudent._id, course: course._id });
  if (!enr) {
    await Enrollment.create({ student: demoStudent._id, course: course._id, status: 'active' });
  }

  let material = await Material.findOne({
    course: course._id,
    originalFileName: 'AI Foundations Guide.pdf',
  });
  if (!material) {
    material = await Material.create({
      course: course._id,
      uploadedBy: demoInstructor._id,
      originalFileName: 'AI Foundations Guide.pdf',
      storedFileName: `demo-ai-${course._id.toString()}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 102400,
      storagePath: `/tmp/demo-ai-${course._id.toString()}.pdf`,
      processingStatus: 'completed',
    });
  }

  let question = await Question.findOne({
    course: course._id,
    questionText: 'Which learning paradigm uses labeled training data?',
  });
  if (!question) {
    question = await Question.create({
      course: course._id,
      material: material._id,
      createdBy: demoInstructor._id,
      questionText: 'Which learning paradigm uses labeled training data?',
      questionType: 'mcq',
      difficulty: 'easy',
      options: ['Supervised Learning', 'Unsupervised Learning', 'Reinforcement Learning', 'Clustering'],
      correctAnswer: 'Supervised Learning',
      explanation: 'Supervised learning trains on labeled input-output pairs.',
      validationStatus: 'supported',
      approvalStatus: 'approved',
    });
  }

  let quiz = await Quiz.findOne({ course: course._id, title: 'AI Basics Check' });
  if (!quiz) {
    quiz = await Quiz.create({
      course: course._id,
      title: 'AI Basics Check',
      questions: [question._id],
      durationMinutes: 15,
      totalMarks: 10,
      passingMarks: 5,
      maxAttempts: 2,
      status: 'published',
      createdBy: demoInstructor._id,
    });
  }

  const existingAtt = await Attempt.findOne({
    quiz: quiz._id,
    student: demoStudent._id,
    attemptNumber: 1,
  });
  if (!existingAtt) {
    const att = await Attempt.create({
      quiz: quiz._id,
      course: course._id,
      student: demoStudent._id,
      attemptNumber: 1,
      questionSnapshots: [
        {
          questionId: question._id,
          questionText: question.questionText,
          questionType: question.questionType,
          options: question.options,
          correctAnswer: 'Supervised Learning',
          marks: 10,
        },
      ],
      startedAt: new Date(Date.now() - 1800 * 1000),
      submittedAt: new Date(Date.now() - 900 * 1000),
      status: 'submitted',
      score: 10,
      totalMarks: 10,
      passingMarks: 5,
      percentage: 100,
      passed: true,
      reviewStatus: 'not_required',
    });

    await Answer.create({
      attempt: att._id,
      question: question._id,
      answer: 'Supervised Learning',
      isCorrect: true,
      marksAwarded: 10,
      gradedBy: 'auto',
    });
  }

  await Progress.findOneAndUpdate(
    { student: demoStudent._id, course: course._id },
    {
      $addToSet: { completedMaterials: material._id, completedQuizzes: quiz._id },
      $set: { averageScore: 100, lastAccessedAt: new Date() },
    },
    { upsert: true, new: true }
  );

  console.log('Demo accounts and connected data seeded successfully.');
  await mongoose.connection.close();
};

run().catch((err) => {
  console.error('Demo accounts seed failed:', err.message);
  process.exit(1);
});
