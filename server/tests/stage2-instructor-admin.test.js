import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import AuditLog from '../src/models/AuditLog.js';

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  const createdUserIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const base = `http://127.0.0.1:${httpServer.address().port}/api/v1`;

    const pwHash = await bcrypt.hash('Password123!', 10);
    const admin = await User.create({
      name: 'Admin',
      email: `s2-admin-${tag}@example.com`,
      passwordHash: pwHash,
      role: 'admin',
      approvalStatus: 'approved',
    });
    createdEmails.push(admin.email);
    createdUserIds.push(admin._id);
    const adminToken = jwt.sign({ sub: admin._id.toString(), role: 'admin' }, env.jwtSecret, { expiresIn: '1h' });

    // 1. Public instructor application creates pending account without token
    const instEmail = `s2-inst-${tag}@example.com`;
    createdEmails.push(instEmail);
    const appRes = await fetch(`${base}/auth/register-instructor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Pending Inst',
        email: instEmail,
        password: 'Password123!',
        department: 'CS',
        institution: 'Tech Univ',
      }),
    });
    assert.equal(appRes.status, 201);
    const appBody = await appRes.json();
    assert.equal(appBody.token, undefined);
    assert.equal(appBody.user.role, 'instructor');
    assert.equal(appBody.user.approvalStatus, 'pending');
    createdUserIds.push(appBody.user.id);
    console.log('1. Instructor application creates pending account without token (201): PASS');

    // 2. Duplicate instructor email rejected (409)
    const dupRes = await fetch(`${base}/auth/register-instructor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Dup', email: instEmail, password: 'Password123!' }),
    });
    assert.equal(dupRes.status, 409);
    console.log('2. Duplicate instructor email rejected (409): PASS');

    // 3. Pending instructor login blocked (403) & forged/old token blocked (403)
    const pendLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: instEmail, password: 'Password123!' }),
    });
    assert.equal(pendLogin.status, 403);

    const oldToken = jwt.sign({ sub: appBody.user.id, role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const oldTokenUse = await fetch(`${base}/auth/me`, {
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.equal(oldTokenUse.status, 403);
    console.log('3. Pending instructor login & token blocked (403): PASS');

    // 4. Non-admin blocked from admin endpoints (403)
    const stuEmail = `s2-stu-${tag}@example.com`;
    createdEmails.push(stuEmail);
    const stuReg = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Stu', email: stuEmail, password: 'Password123!' }),
    });
    const stuToken = (await stuReg.json()).token;
    const nonAdmin = await fetch(`${base}/admin/instructors/pending`, {
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    assert.equal(nonAdmin.status, 403);
    console.log('4. Non-admin blocked from admin endpoints (403): PASS');

    // 5. Admin approves instructor, AuditLog recorded, instructor can now log in
    const apprRes = await fetch(`${base}/admin/instructors/${appBody.user.id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(apprRes.status, 200);
    assert.equal((await apprRes.json()).instructor.approvalStatus, 'approved');

    const okLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: instEmail, password: 'Password123!' }),
    });
    assert.equal(okLogin.status, 200);
    console.log('5. Admin approves instructor (200) & approved instructor logs in (200): PASS');

    // 6. Admin suspends instructor -> login & token blocked (403) & AuditLog recorded
    const suspRes = await fetch(`${base}/admin/instructors/${appBody.user.id}/suspend`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ reason: 'Policy violation' }),
    });
    assert.equal(suspRes.status, 200);

    const suspLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: instEmail, password: 'Password123!' }),
    });
    assert.equal(suspLogin.status, 403);

    const logs = await AuditLog.find({ resourceId: appBody.user.id });
    assert.equal(logs.length, 2);
    console.log('6. Admin suspends instructor (200), login blocked (403), AuditLog recorded: PASS');
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        AuditLog.deleteMany({ resourceId: { $in: createdUserIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Stage 2 test records');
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
  console.error('Stage 2 test FAILED:', err);
  process.exit(1);
});
