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
import { backfillStudentEnrollments } from '../scripts/backfill-student-enrollments.js';

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: '1h' });

const run = async () => {
  await mongoose.connect(env.mongodbUri);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const ts = Date.now();
  const createdIds = { users: [], courses: [] };

  try {
    const pwHash = await bcrypt.hash('Password123!', 10);
    const instructor = await User.create({
      name: 'AutoEnroll Inst',
      email: `ae-inst-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'instructor',
      approvalStatus: 'approved',
    });
    const existingStudent = await User.create({
      name: 'Existing Stu',
      email: `ae-existing-${ts}@test.local`,
      passwordHash: pwHash,
      role: 'student',
      approvalStatus: 'approved',
    });
    createdIds.users.push(instructor._id, existingStudent._id);

    const instToken = signToken(instructor);

    const pubCourse = await Course.create({
      title: `AE Published ${ts}`,
      description: 'Published course',
      instructor: instructor._id,
      status: 'published',
    });
    const draftCourse = await Course.create({
      title: `AE Draft ${ts}`,
      description: 'Draft course',
      instructor: instructor._id,
      status: 'draft',
    });
    createdIds.courses.push(pubCourse._id, draftCourse._id);

    // 1-3. New student registration auto-enrolls in published courses only
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'New Stu',
        email: `ae-new-${ts}@test.local`,
        password: 'Password123!',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    const newStudentId = regBody.user.id;
    createdIds.users.push(newStudentId);

    const newStuEnrollments = await Enrollment.find({ student: newStudentId }).lean();
    const enrolledCourseIds = new Set(newStuEnrollments.map((e) => e.course.toString()));
    assert.equal(enrolledCourseIds.has(pubCourse._id.toString()), true);
    assert.equal(enrolledCourseIds.has(draftCourse._id.toString()), false);
    console.log('1. New student auto-enrolled in published courses only (draft excluded): PASS');

    // 2. Mark existingStudent as completed in pubCourse, then publish draftCourse
    await Enrollment.create({
      student: existingStudent._id,
      course: pubCourse._id,
      status: 'completed',
    });

    const pubDraftRes = await fetch(`${baseUrl}/courses/${draftCourse._id}/publish`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instToken}`,
      },
      body: JSON.stringify({ status: 'published' }),
    });
    assert.equal(pubDraftRes.status, 200);

    const existingInDraft = await Enrollment.findOne({
      student: existingStudent._id,
      course: draftCourse._id,
    });
    assert.equal(existingInDraft?.status, 'active');

    const existingInPub = await Enrollment.findOne({
      student: existingStudent._id,
      course: pubCourse._id,
    });
    assert.equal(existingInPub?.status, 'completed');
    console.log('2. Publishing course enrolls eligible students & preserves completed enrollments: PASS');

    // 3. Backfill without confirm fails
    await assert.rejects(() => backfillStudentEnrollments({ dryRun: false, confirm: false }), /--confirm/);
    console.log('3. Backfill without --confirm refuses to write: PASS');

    // 4. Backfill dry-run & confirmed run + idempotency
    const drySummary = await backfillStudentEnrollments({
      dryRun: true,
      connectFn: async () => {},
      disconnectFn: async () => {},
    });
    assert.ok(drySummary.publishedCourses >= 2);

    const run1 = await backfillStudentEnrollments({
      confirm: true,
      connectFn: async () => {},
      disconnectFn: async () => {},
    });
    const run2 = await backfillStudentEnrollments({
      confirm: true,
      connectFn: async () => {},
      disconnectFn: async () => {},
    });
    assert.equal(run2.newEnrollments, 0);
    console.log('4. Backfill dry-run & idempotent confirmed run: PASS');
  } finally {
    await Enrollment.deleteMany({
      $or: [{ student: { $in: createdIds.users } }, { course: { $in: createdIds.courses } }],
    });
    await Course.deleteMany({ _id: { $in: createdIds.courses } });
    await User.deleteMany({ _id: { $in: createdIds.users } });
    server.close();
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error('Auto-enrollment test FAILED:', err);
  process.exit(1);
});
