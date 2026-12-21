import mongoose from 'mongoose';
import assert from 'node:assert/strict';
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

    // 1. Weak password rejected (400)
    const weakRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: `weak-${tag}@example.com`, password: 'weak' }),
    });
    assert.equal(weakRes.status, 400);
    console.log('1. Weak password validation (400): PASS');

    // 2. Public registration always creates student, never returns passwordHash
    const studentEmail = `student-${tag}@example.com`;
    createdEmails.push(studentEmail);
    const regRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Student One',
        email: `  ${studentEmail.toUpperCase()} `,
        password: 'Password123',
        role: 'instructor',
      }),
    });
    const regBody = await regRes.json();
    assert.equal(regRes.status, 201);
    assert.equal(regBody.user.role, 'student');
    assert.equal(regBody.user.email, studentEmail);
    assert.equal(regBody.user.passwordHash, undefined);
    assert.ok(regBody.token);
    console.log('2. Registration creates student & omits passwordHash (201): PASS');

    // 3. Duplicate email rejected (409)
    const dupRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Dup', email: studentEmail, password: 'Password123' }),
    });
    assert.equal(dupRes.status, 409);
    console.log('3. Duplicate email rejected (409): PASS');

    // 4. Login: valid, wrong password, inactive user
    const loginOk = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: 'Password123' }),
    });
    assert.equal(loginOk.status, 200);
    const loginBody = await loginOk.json();
    assert.ok(loginBody.token);
    assert.equal(loginBody.user.passwordHash, undefined);

    const loginBad = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: 'WrongPassword1' }),
    });
    assert.equal(loginBad.status, 401);
    console.log('4. Login valid (200) & invalid credentials (401): PASS');

    // 5. /me unauthenticated (401) vs authenticated (200)
    const meUnauth = await fetch(`${baseUrl}/me`);
    assert.equal(meUnauth.status, 401);

    const meAuth = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(meAuth.status, 200);
    const meBody = await meAuth.json();
    assert.equal(meBody.user.email, studentEmail);
    console.log('5. GET /me unauthenticated (401) & authenticated (200): PASS');

    // 6. RBAC: student -> 403, instructor -> 200
    const instForbidden = await fetch(`${baseUrl}/instructor-check`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(instForbidden.status, 403);

    const instEmail = `instructor-${tag}@example.com`;
    createdEmails.push(instEmail);
    const passwordHash = await bcrypt.hash('Password123', 10);
    await User.create({
      name: 'Instructor One',
      email: instEmail,
      passwordHash,
      role: 'instructor',
    });

    const instLogin = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: instEmail, password: 'Password123' }),
    });
    const instToken = (await instLogin.json()).token;

    const instAllowed = await fetch(`${baseUrl}/instructor-check`, {
      headers: { Authorization: `Bearer ${instToken}` },
    });
    assert.equal(instAllowed.status, 200);
    console.log('6. RBAC student (403) & instructor (200): PASS');

    // 7. Logout (200)
    const logoutRes = await fetch(`${baseUrl}/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(logoutRes.status, 200);
    console.log('7. POST /logout (200): PASS');
  } finally {
    if (mongoose.connection.readyState === 1 && createdEmails.length > 0) {
      await User.deleteMany({ email: { $in: createdEmails } });
      console.log('Cleanup: Removed isolated test users');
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
  console.error('Phase 3 test FAILED:', err);
  process.exit(1);
});
