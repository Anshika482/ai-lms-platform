import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  const createdCourseIds = [];
  const createdEnrollmentIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/courses`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst 1', email: `p4-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst 2', email: `p4-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const student = await User.create({ name: 'Student 1', email: `p4-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, student.email);

    const token1 = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const token2 = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stuToken = jwt.sign({ sub: student._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    // 1. Instructor creates a course
    const c1Res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ title: `AI Foundations ${tag}`, description: 'Learn AI basics', category: 'AI', difficulty: 'beginner' }),
    });
    assert.equal(c1Res.status, 201);
    const c1 = (await c1Res.json()).course;
    createdCourseIds.push(c1._id);
    assert.equal(c1.instructor, inst1._id.toString());
    assert.equal(c1.status, 'draft');
    console.log('1. Instructor creates course (201): PASS');

    // 2. Student cannot create a course (403)
    const stuCreate = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({ title: 'Unauthorized Course' }),
    });
    assert.equal(stuCreate.status, 403);
    console.log('2. Student cannot create course (403): PASS');

    // 18. Request body cannot override instructor ownership (400 strict)
    const overrideRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ title: 'Override Test', instructor: inst2._id.toString() }),
    });
    assert.equal(overrideRes.status, 400);
    console.log('3. Request body cannot override instructor ownership (400): PASS');

    // 3. Instructor lists own courses
    const instList = await fetch(`${baseUrl}/instructor`, { headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(instList.status, 200);
    const instListBody = await instList.json();
    assert.ok(instListBody.courses.some((c) => c._id === c1._id));
    console.log('4. Instructor lists own courses (200): PASS');

    // 4. Instructor cannot see another instructor's unpublished course (404)
    const otherUnpub = await fetch(`${baseUrl}/${c1._id}`, { headers: { Authorization: `Bearer ${token2}` } });
    assert.equal(otherUnpub.status, 404);
    console.log('5. Instructor cannot see another instructor unpublished course (404): PASS');

    // 6 & 8. Student cannot see unpublished courses in list or detail
    const stuListUnpub = await fetch(`${baseUrl}?search=${tag}`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal((await stuListUnpub.json()).courses.length, 0);
    const stuDetailUnpub = await fetch(`${baseUrl}/${c1._id}`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuDetailUnpub.status, 404);
    console.log('6. Student cannot see unpublished courses in list or detail (404): PASS');

    // 9. Instructor updates own course
    const updRes = await fetch(`${baseUrl}/${c1._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ title: `AI Foundations Updated ${tag}` }),
    });
    assert.equal(updRes.status, 200);
    console.log('7. Instructor updates own course (200): PASS');

    // 10 & 11. Other instructor (403) and student (403) cannot update
    const updOther = await fetch(`${baseUrl}/${c1._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
      body: JSON.stringify({ title: 'Hacked' }),
    });
    assert.equal(updOther.status, 403);
    const updStu = await fetch(`${baseUrl}/${c1._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({ title: 'Hacked' }),
    });
    assert.equal(updStu.status, 403);
    console.log('8. Other instructor & student blocked from updating (403): PASS');

    // 12 & 13. Student cannot publish (403); instructor publishes own course (200)
    const pubStu = await fetch(`${baseUrl}/${c1._id}/publish`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({ status: 'published' }),
    });
    assert.equal(pubStu.status, 403);

    const pubInst = await fetch(`${baseUrl}/${c1._id}/publish`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ status: 'published' }),
    });
    assert.equal(pubInst.status, 200);
    console.log('9. Instructor publishes course (200) & student blocked (403): PASS');

    // 5, 7, 17. Student lists published courses with search/pagination & views detail
    const stuListPub = await fetch(`${baseUrl}?search=${tag}&page=1&limit=5`, {
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    const stuListPubBody = await stuListPub.json();
    assert.equal(stuListPub.status, 200);
    assert.equal(stuListPubBody.courses.length, 1);
    assert.equal(stuListPubBody.courses[0].instructor.passwordHash, undefined);

    const stuDetailPub = await fetch(`${baseUrl}/${c1._id}`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuDetailPub.status, 200);
    console.log('10. Student lists/searches published courses & views detail (200): PASS');

    // 16. Invalid ObjectId returns 400
    const badId = await fetch(`${baseUrl}/not-an-object-id`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(badId.status, 400);
    console.log('11. Invalid ObjectId returns 400: PASS');

    // 15. Deletion rejected (409) when Enrollment exists
    const enr = await Enrollment.create({ student: student._id, course: c1._id });
    createdEnrollmentIds.push(enr._id);
    const delConflict = await fetch(`${baseUrl}/${c1._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(delConflict.status, 409);
    console.log('12. Deletion rejected when enrollments exist (409): PASS');

    // 14. Eligible course deletion succeeds (200)
    await Enrollment.deleteOne({ _id: enr._id });
    const delOk = await fetch(`${baseUrl}/${c1._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(delOk.status, 200);
    console.log('13. Eligible course deleted (200): PASS');
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Enrollment.deleteMany({ _id: { $in: createdEnrollmentIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 4 test records');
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
  console.error('Phase 4 test FAILED:', err);
  process.exit(1);
});
