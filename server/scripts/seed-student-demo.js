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
import Progress from '../src/models/Progress.js';

const STUDENT_EMAIL = 'test@gmail.com';

const COURSES_SPEC = [
  {
    title: 'Data Structures and Algorithms',
    category: 'Computer Science',
    difficulty: 'intermediate',
    description: 'Trees, graphs, dynamic programming, and algorithmic complexity.',
    quizzes: [
      { title: 'Arrays & Linked Lists Quiz', score: 6, total: 10, daysAgo: 20 },
      { title: 'Trees & Graphs Assessment', score: 8, total: 10, daysAgo: 12 },
      { title: 'Dynamic Programming Quiz', score: 9, total: 10, daysAgo: 3 },
    ],
  },
  {
    title: 'Database Management Systems',
    category: 'Computer Science',
    difficulty: 'intermediate',
    description: 'Relational algebra, SQL, indexing, and transaction management.',
    quizzes: [
      { title: 'ER Modeling & SQL Basics', score: 7, total: 10, daysAgo: 18 },
      { title: 'Normalization & Indexing Quiz', score: 8, total: 10, daysAgo: 7 },
    ],
  },
  {
    title: 'Machine Learning',
    category: 'AI & Data Science',
    difficulty: 'advanced',
    description: 'Supervised learning, regression, classification, and neural networks.',
    quizzes: [
      { title: 'Linear & Logistic Regression', score: 5, total: 10, daysAgo: 15 },
      { title: 'Decision Trees & Ensembles', score: 7, total: 10, daysAgo: 9 },
      { title: 'Neural Networks Quiz', score: 9, total: 10, daysAgo: 2 },
    ],
  },
  {
    title: 'Operating Systems',
    category: 'Systems',
    difficulty: 'intermediate',
    description: 'Processes, threads, scheduling, deadlocks, and virtual memory.',
    quizzes: [
      { title: 'Process Scheduling Quiz', score: 4, total: 10, daysAgo: 14 },
      { title: 'Memory Management Quiz', score: 7, total: 10, daysAgo: 5 },
    ],
  },
  {
    title: 'Computer Networks',
    category: 'Networking',
    difficulty: 'beginner',
    description: 'OSI model, TCP/IP, routing protocols, and network security.',
    quizzes: [
      { title: 'TCP/IP & Subnetting Quiz', score: 8, total: 10, daysAgo: 6 },
      { title: 'Routing & DNS Assessment', score: null, total: 10, daysAgo: 0 }, // pending quiz
    ],
  },
];

const run = async () => {
  if (env.nodeEnv === 'production') {
    console.error('Refusing to run demo seed script in production environment.');
    process.exit(1);
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });

  const student = await User.findOne({ email: STUDENT_EMAIL });
  if (!student) {
    console.error(`Student account ${STUDENT_EMAIL} not found. Please register it first.`);
    await mongoose.connection.close();
    process.exit(1);
  }
  if (student.role !== 'student') {
    console.error(`Account ${STUDENT_EMAIL} has role "${student.role}", expected "student".`);
    await mongoose.connection.close();
    process.exit(1);
  }

  let instructor = await User.findOne({ role: 'instructor', approvalStatus: 'approved' });
  if (!instructor) {
    const pwHash = await bcrypt.hash('DemoInstructor123!', 10);
    instructor = await User.create({
      name: 'Demo Instructor',
      email: 'demo-instructor@ailms.local',
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
    });
  }

  let createdCourses = 0;
  let createdEnrollments = 0;
  let createdQuizzes = 0;
  let createdAttempts = 0;

  for (const spec of COURSES_SPEC) {
    let course = await Course.findOne({ title: spec.title });
    if (!course) {
      course = await Course.create({
        title: spec.title,
        description: spec.description,
        category: spec.category,
        difficulty: spec.difficulty,
        instructor: instructor._id,
        status: 'published',
      });
      createdCourses += 1;
    }

    const existingEnr = await Enrollment.findOne({ student: student._id, course: course._id });
    if (!existingEnr) {
      await Enrollment.create({ student: student._id, course: course._id, status: 'active' });
      createdEnrollments += 1;
    }

    let material = await Material.findOne({ course: course._id, originalFileName: `${spec.title} Notes.pdf` });
    if (!material) {
      material = await Material.create({
        course: course._id,
        uploadedBy: instructor._id,
        originalFileName: `${spec.title} Notes.pdf`,
        storedFileName: `demo-${course._id.toString()}.pdf`,
        mimeType: 'application/pdf',
        fileSize: 204800,
        storagePath: `/tmp/demo-${course._id.toString()}.pdf`,
        processingStatus: 'completed',
      });
    }

    let question = await Question.findOne({ course: course._id, material: material._id });
    if (!question) {
      question = await Question.create({
        course: course._id,
        material: material._id,
        createdBy: instructor._id,
        questionText: `Core concept check for ${spec.title}`,
        questionType: 'mcq',
        difficulty: 'medium',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'Option A',
        explanation: 'Demo explanation',
        validationStatus: 'supported',
        approvalStatus: 'approved',
      });
    }

    const completedQuizIds = [];
    const percentages = [];

    for (const qSpec of spec.quizzes) {
      let quiz = await Quiz.findOne({ course: course._id, title: qSpec.title });
      if (!quiz) {
        quiz = await Quiz.create({
          course: course._id,
          title: qSpec.title,
          questions: [question._id],
          durationMinutes: 20,
          totalMarks: qSpec.total,
          passingMarks: 5,
          maxAttempts: 2,
          status: 'published',
          createdBy: instructor._id,
        });
        createdQuizzes += 1;
      }

      if (qSpec.score !== null) {
        const existingAtt = await Attempt.findOne({
          quiz: quiz._id,
          student: student._id,
          attemptNumber: 1,
        });

        const pct = Math.round((qSpec.score / qSpec.total) * 10000) / 100;
        const submittedAt = new Date(Date.now() - qSpec.daysAgo * 24 * 60 * 60 * 1000);

        if (!existingAtt) {
          await Attempt.create({
            quiz: quiz._id,
            course: course._id,
            student: student._id,
            attemptNumber: 1,
            questionSnapshots: [
              {
                questionId: question._id,
                questionText: question.questionText,
                questionType: question.questionType,
                options: question.options,
                correctAnswer: 'Option A',
                marks: qSpec.total,
              },
            ],
            startedAt: new Date(submittedAt.getTime() - 10 * 60 * 1000),
            submittedAt,
            status: 'submitted',
            score: qSpec.score,
            totalMarks: qSpec.total,
            passingMarks: 5,
            percentage: pct,
            passed: qSpec.score >= 5,
            reviewStatus: 'not_required',
          });
          createdAttempts += 1;
        }

        completedQuizIds.push(quiz._id);
        percentages.push(pct);
      }
    }

    const avgScore =
      percentages.length > 0
        ? Math.round((percentages.reduce((s, p) => s + p, 0) / percentages.length) * 100) / 100
        : 0;

    await Progress.findOneAndUpdate(
      { student: student._id, course: course._id },
      {
        $addToSet: {
          completedMaterials: material._id,
          completedQuizzes: { $each: completedQuizIds },
        },
        $set: { averageScore: avgScore, lastAccessedAt: new Date() },
      },
      { upsert: true, new: true }
    );
  }

  console.log(
    `Seed complete for ${STUDENT_EMAIL}: created ${createdCourses} courses, ${createdEnrollments} enrollments, ${createdQuizzes} quizzes, ${createdAttempts} attempts.`
  );
  await mongoose.connection.close();
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
