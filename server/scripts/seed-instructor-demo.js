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

const INSTRUCTOR_EMAIL = 'test3@gmail.com';

const COURSES_SPEC = [
  {
    title: 'Introduction to Artificial Intelligence',
    category: 'Artificial Intelligence',
    difficulty: 'intermediate',
    status: 'published',
    description: 'Search algorithms, knowledge representation, probabilistic reasoning, and machine learning foundations.',
  },
  {
    title: 'Cloud Computing Architecture',
    category: 'Cloud & Systems',
    difficulty: 'intermediate',
    status: 'published',
    description: 'Distributed systems, virtualization, container orchestration, and scalable cloud storage.',
  },
  {
    title: 'Compiler Design',
    category: 'Computer Science',
    difficulty: 'advanced',
    status: 'draft',
    description: 'Lexical analysis, parsing, semantic checking, intermediate code generation, and optimization.',
  },
];

const run = async () => {
  if (env.nodeEnv === 'production') {
    console.error('Refusing to run demo seed script in production environment.');
    process.exit(1);
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });

  const instructor = await User.findOne({ email: INSTRUCTOR_EMAIL });
  if (!instructor) {
    console.error(`Instructor account ${INSTRUCTOR_EMAIL} not found.`);
    await mongoose.connection.close();
    process.exit(1);
  }
  if (instructor.role !== 'instructor') {
    console.error(`Account ${INSTRUCTOR_EMAIL} has role "${instructor.role}", expected "instructor".`);
    await mongoose.connection.close();
    process.exit(1);
  }

  let demoStudent = await User.findOne({ email: 'demo-student-inst3@ailms.local' });
  if (!demoStudent) {
    const pwHash = await bcrypt.hash('DemoStudent123!', 10);
    demoStudent = await User.create({
      name: 'Demo Student',
      email: 'demo-student-inst3@ailms.local',
      passwordHash: pwHash,
      role: 'student',
      approvalStatus: 'approved',
    });
  }

  let createdCourses = 0;
  let createdMaterials = 0;
  let createdQuestions = 0;
  let createdQuizzes = 0;
  let createdAttempts = 0;

  for (const spec of COURSES_SPEC) {
    let course = await Course.findOne({ title: spec.title, instructor: instructor._id });
    if (!course) {
      course = await Course.create({
        ...spec,
        instructor: instructor._id,
      });
      createdCourses += 1;
    }

    let material = await Material.findOne({
      course: course._id,
      originalFileName: `${spec.title} Lecture Notes.pdf`,
    });
    if (!material) {
      material = await Material.create({
        course: course._id,
        uploadedBy: instructor._id,
        originalFileName: `${spec.title} Lecture Notes.pdf`,
        storedFileName: `inst3-demo-${course._id.toString()}.pdf`,
        mimeType: 'application/pdf',
        fileSize: 245760,
        storagePath: `/tmp/inst3-demo-${course._id.toString()}.pdf`,
        processingStatus: 'completed',
      });
      createdMaterials += 1;
    }

    let mcq = await Question.findOne({
      course: course._id,
      questionText: `Which concept is central to ${spec.title}?`,
    });
    if (!mcq) {
      mcq = await Question.create({
        course: course._id,
        material: material._id,
        createdBy: instructor._id,
        questionText: `Which concept is central to ${spec.title}?`,
        questionType: 'mcq',
        difficulty: 'easy',
        options: ['Core Principles', 'Unrelated Topic', 'Deprecated Method', 'None of the above'],
        correctAnswer: 'Core Principles',
        explanation: `Core Principles form the foundation of ${spec.title}.`,
        validationStatus: 'supported',
        approvalStatus: 'approved',
      });
      createdQuestions += 1;
    }

    let shortQ = await Question.findOne({
      course: course._id,
      questionText: `Explain a real-world application of ${spec.title}.`,
    });
    if (!shortQ) {
      shortQ = await Question.create({
        course: course._id,
        material: material._id,
        createdBy: instructor._id,
        questionText: `Explain a real-world application of ${spec.title}.`,
        questionType: 'short_answer',
        difficulty: 'medium',
        options: [],
        correctAnswer: `Practical systems in ${spec.title} solve real-world engineering problems.`,
        explanation: 'Requires instructor review.',
        validationStatus: 'supported',
        approvalStatus: 'approved',
      });
      createdQuestions += 1;
    }

    if (spec.status === 'published') {
      const enr = await Enrollment.findOne({ student: demoStudent._id, course: course._id });
      if (!enr) {
        await Enrollment.create({ student: demoStudent._id, course: course._id, status: 'active' });
      }

      let quiz = await Quiz.findOne({ course: course._id, title: `${spec.title} — Midterm Quiz` });
      if (!quiz) {
        quiz = await Quiz.create({
          course: course._id,
          title: `${spec.title} — Midterm Quiz`,
          questions: [mcq._id, shortQ._id],
          durationMinutes: 25,
          totalMarks: 10,
          passingMarks: 5,
          maxAttempts: 2,
          status: 'published',
          createdBy: instructor._id,
        });
        createdQuizzes += 1;
      }

      const existingAttempt = await Attempt.findOne({
        quiz: quiz._id,
        student: demoStudent._id,
        attemptNumber: 1,
      });
      if (!existingAttempt) {
        const attempt = await Attempt.create({
          quiz: quiz._id,
          course: course._id,
          student: demoStudent._id,
          attemptNumber: 1,
          questionSnapshots: [
            {
              questionId: mcq._id,
              questionText: mcq.questionText,
              questionType: mcq.questionType,
              options: mcq.options,
              correctAnswer: 'Core Principles',
              marks: 5,
            },
            {
              questionId: shortQ._id,
              questionText: shortQ.questionText,
              questionType: shortQ.questionType,
              options: [],
              correctAnswer: shortQ.correctAnswer,
              marks: 5,
            },
          ],
          startedAt: new Date(Date.now() - 3600 * 1000),
          submittedAt: new Date(Date.now() - 1800 * 1000),
          status: 'submitted',
          score: 5,
          totalMarks: 10,
          passingMarks: 5,
          percentage: 50,
          passed: true,
          reviewStatus: 'pending_review',
        });

        await Answer.create([
          {
            attempt: attempt._id,
            question: mcq._id,
            answer: 'Core Principles',
            isCorrect: true,
            marksAwarded: 5,
            gradedBy: 'auto',
          },
          {
            attempt: attempt._id,
            question: shortQ._id,
            answer: `Used in modern ${spec.title} systems.`,
            isCorrect: null,
            marksAwarded: 0,
            gradedBy: 'instructor',
          },
        ]);
        createdAttempts += 1;
      }
    }
  }

  console.log(
    `Instructor seed complete for ${INSTRUCTOR_EMAIL}: created ${createdCourses} courses, ${createdMaterials} materials, ${createdQuestions} questions, ${createdQuizzes} quizzes, ${createdAttempts} attempts.`
  );
  await mongoose.connection.close();
};

run().catch((err) => {
  console.error('Instructor seed failed:', err.message);
  process.exit(1);
});
