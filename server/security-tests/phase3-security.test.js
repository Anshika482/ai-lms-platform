import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/auth`;

    // Setup isolated student and instructor accounts
    const studentEmail = `sec-student-${tag}@example.com`;
    const instEmail = `sec-instructor-${tag}@example.com`;
    createdEmails.push(studentEmail, instEmail);

    // Register student
    const regRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sec Student',
        email: studentEmail,
        password: 'Password123!',
      }),
    });
    const regBody = await regRes.json();
    assert.equal(regRes.status, 201);
    const studentToken = regBody.token;
    const studentId = regBody.user.id;

    // Create instructor directly in DB
    const instHash = await bcrypt.hash('Password123!', 10);
    const instructor = await User.create({
      name: 'Sec Instructor',
      email: instEmail,
      passwordHash: instHash,
      role: 'instructor',
    });

    const loginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: instEmail, password: 'Password123!' }),
    });
    const loginBody = await loginRes.json();
    assert.equal(loginRes.status, 200);
    const instToken = loginBody.token;

    // 1. Expired JWT returns HTTP 401
    const expiredToken = jwt.sign({ sub: studentId, role: 'student' }, env.jwtSecret, {
      expiresIn: '-1s',
    });
    const expRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expRes.status, 401);
    console.log('1. Expired JWT returns HTTP 401: PASS');

    // 2. Malformed JWT returns HTTP 401
    const malRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: 'Bearer not.a.valid.jwt' },
    });
    assert.equal(malRes.status, 401);
    console.log('2. Malformed JWT returns HTTP 401: PASS');

    // 3. Deleted user with an otherwise valid JWT returns HTTP 401
    const deletedEmail = `sec-deleted-${tag}@example.com`;
    const deletedUser = await User.create({
      name: 'Deleted User',
      email: deletedEmail,
      passwordHash: instHash,
      role: 'student',
    });
    const deletedToken = jwt.sign({ sub: deletedUser._id.toString(), role: 'student' }, env.jwtSecret, {
      expiresIn: '1h',
    });
    await User.deleteOne({ _id: deletedUser._id });
    const delRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${deletedToken}` },
    });
    assert.equal(delRes.status, 401);
    console.log('3. Deleted user with valid JWT returns HTTP 401: PASS');

    // 4. Inactive user with an otherwise valid JWT returns HTTP 401
    const inactiveEmail = `sec-inactive-${tag}@example.com`;
    createdEmails.push(inactiveEmail);
    const inactiveUser = await User.create({
      name: 'Inactive User',
      email: inactiveEmail,
      passwordHash: instHash,
      role: 'student',
      isActive: false,
    });
    const inactiveToken = jwt.sign({ sub: inactiveUser._id.toString(), role: 'student' }, env.jwtSecret, {
      expiresIn: '1h',
    });
    const inactRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${inactiveToken}` },
    });
    assert.equal(inactRes.status, 401);
    console.log('4. Inactive user with valid JWT returns HTTP 401: PASS');

    // 5. Public registration with role: "instructor" is rejected (400)
    const regInstRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Fake Instructor',
        email: `sec-fake-inst-${tag}@example.com`,
        password: 'Password123!',
        role: 'instructor',
      }),
    });
    assert.equal(regInstRes.status, 400);
    console.log('5. Public registration with role: "instructor" rejected (400): PASS');

    // 6. Public registration with role: "admin" is rejected (400)
    const regAdminRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Fake Admin',
        email: `sec-fake-admin-${tag}@example.com`,
        password: 'Password123!',
        role: 'admin',
      }),
    });
    assert.equal(regAdminRes.status, 400);
    console.log('6. Public registration with role: "admin" rejected (400): PASS');

    // 7. passwordHash never appears in registration, login, or /me responses
    const meRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const meBody = await meRes.json();
    assert.equal(regBody.user.passwordHash, undefined);
    assert.equal(loginBody.user.passwordHash, undefined);
    assert.equal(meBody.user.passwordHash, undefined);
    console.log('7. passwordHash omitted in register, login, and /me: PASS');

    // 8. Student cannot access instructor-only endpoint (403)
    const stuInstRes = await fetch(`${baseUrl}/instructor-check`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(stuInstRes.status, 403);
    console.log('8. Student blocked from instructor endpoint (403): PASS');

    // 9. Instructor can access instructor-only endpoint (200)
    const instOkRes = await fetch(`${baseUrl}/instructor-check`, {
      headers: { Authorization: `Bearer ${instToken}` },
    });
    assert.equal(instOkRes.status, 200);
    console.log('9. Instructor allowed on instructor endpoint (200): PASS');

    // 10. Request with no Authorization header returns HTTP 401
    const noAuthRes = await fetch(`${baseUrl}/me`);
    assert.equal(noAuthRes.status, 401);
    console.log('10. Request with no Authorization header returns HTTP 401: PASS');
  } finally {
    if (mongoose.connection.readyState === 1 && createdEmails.length > 0) {
      await User.deleteMany({ email: { $in: createdEmails } });
      console.log('Cleanup: Removed isolated security test users');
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
  console.error('Security test FAILED:', err);
  process.exit(1);
});
