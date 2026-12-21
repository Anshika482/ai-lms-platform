import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';

const run = async () => {
  await mongoose.connect(env.mongodbUri);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const ts = Date.now();
  const studentEmail = `pwreset-student-${ts}@test.local`;
  const instEmail = `pwreset-inst-${ts}@test.local`;
  const adminEmail = `pwreset-admin-${ts}@test.local`;

  try {
    // 1. Password requirements validation on student registration (missing symbol)
    const weakRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Weak Pass', email: studentEmail, password: 'Password123' }),
    });
    assert.equal(weakRes.status, 400);
    console.log('1. Password without symbol rejected on registration (400): PASS');

    // 2. Successful student registration with symbol
    const regStudentRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Reset Student', email: studentEmail, password: 'Password123!' }),
    });
    assert.equal(regStudentRes.status, 201);
    console.log('2. Student registration with valid password (201): PASS');

    // 3. Successful instructor registration with symbol
    const regInstRes = await fetch(`${baseUrl}/auth/register-instructor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Reset Inst', email: instEmail, password: 'Password123!' }),
    });
    assert.equal(regInstRes.status, 201);
    console.log('3. Instructor registration with valid password (201): PASS');

    // 4. Create admin user & verify admin forgot-password does NOT store a token
    await User.create({
      name: 'Reset Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      role: 'admin',
      approvalStatus: 'approved',
    });
    const adminForgotRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail }),
    });
    assert.equal(adminForgotRes.status, 200);
    const adminDoc = await User.findOne({ email: adminEmail }).select('+resetPasswordTokenHash');
    assert.equal(adminDoc.resetPasswordTokenHash, undefined);
    console.log('4. Admin forgot-password returns generic 200 without issuing token: PASS');

    // 5. Unknown email returns generic 200
    const unknownRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `unknown-${ts}@test.local` }),
    });
    assert.equal(unknownRes.status, 200);
    console.log('5. Unknown email returns generic 200: PASS');

    // 6. Student & Instructor forgot-password store hashed token
    const stuForgot = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail }),
    });
    assert.equal(stuForgot.status, 200);
    const stuDoc = await User.findOne({ email: studentEmail }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');
    assert.ok(stuDoc.resetPasswordTokenHash && stuDoc.resetPasswordExpiresAt > new Date());
    console.log('6. Student forgot-password stores hashed token: PASS');

    const instForgot = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: instEmail }),
    });
    assert.equal(instForgot.status, 200);
    const instDoc = await User.findOne({ email: instEmail }).select('+resetPasswordTokenHash');
    assert.ok(instDoc.resetPasswordTokenHash);
    console.log('7. Instructor forgot-password stores hashed token: PASS');

    // 8. Invalid reset token rejected (400)
    const invalidRes = await fetch(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'invalid-token', password: 'NewPassword1!' }),
    });
    assert.equal(invalidRes.status, 400);
    console.log('8. Invalid reset token rejected (400): PASS');

    // 9. Expired reset token rejected (400)
    const rawExpired = crypto.randomBytes(32).toString('hex');
    stuDoc.resetPasswordTokenHash = crypto.createHash('sha256').update(rawExpired).digest('hex');
    stuDoc.resetPasswordExpiresAt = new Date(Date.now() - 60_000);
    await stuDoc.save();
    const expiredRes = await fetch(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawExpired, password: 'NewPassword1!' }),
    });
    assert.equal(expiredRes.status, 400);
    console.log('9. Expired reset token rejected (400): PASS');

    // 10. Successful password reset + single-use token invalidation
    const rawValid = crypto.randomBytes(32).toString('hex');
    stuDoc.resetPasswordTokenHash = crypto.createHash('sha256').update(rawValid).digest('hex');
    stuDoc.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60_000);
    await stuDoc.save();

    const resetOk = await fetch(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawValid, password: 'NewPassword1!' }),
    });
    assert.equal(resetOk.status, 200);
    console.log('10. Successful password reset (200): PASS');

    // 11. Reusing the same token fails (400)
    const reuseRes = await fetch(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawValid, password: 'AnotherPassword1!' }),
    });
    assert.equal(reuseRes.status, 400);
    console.log('11. Reusing reset token rejected (400): PASS');

    // 12. Login with new password works (200)
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: 'NewPassword1!' }),
    });
    assert.equal(loginRes.status, 200);
    console.log('12. Login with newly reset password succeeds (200): PASS');

    // 13. SMTP not configured in production -> 503 & no token stored
    const origNodeEnv = env.nodeEnv;
    const origSmtpHost = env.smtpHost;
    const origSmtpUser = env.smtpUser;
    const origSmtpPass = env.smtpPass;

    try {
      env.nodeEnv = 'production';
      env.smtpHost = '';
      env.smtpUser = '';
      env.smtpPass = '';

      const noSmtpRes = await fetch(`${baseUrl}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: studentEmail }),
      });
      assert.equal(noSmtpRes.status, 503);
      const noSmtpDoc = await User.findOne({ email: studentEmail }).select('+resetPasswordTokenHash');
      assert.equal(noSmtpDoc.resetPasswordTokenHash, undefined);
      console.log('13. SMTP not configured in production returns 503 & clears token: PASS');

      // 14. SMTP delivery failure -> 503 & no token stored
      env.smtpHost = '127.0.0.1';
      env.smtpPort = 1;
      env.smtpUser = 'user';
      env.smtpPass = 'pass';

      const failSmtpRes = await fetch(`${baseUrl}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: studentEmail }),
      });
      assert.equal(failSmtpRes.status, 503);
      const failSmtpDoc = await User.findOne({ email: studentEmail }).select('+resetPasswordTokenHash');
      assert.equal(failSmtpDoc.resetPasswordTokenHash, undefined);
      console.log('14. SMTP delivery failure returns 503 & clears token: PASS');
    } finally {
      env.nodeEnv = origNodeEnv;
      env.smtpHost = origSmtpHost;
      env.smtpUser = origSmtpUser;
      env.smtpPass = origSmtpPass;
    }
  } finally {
    await User.deleteMany({ email: { $in: [studentEmail, instEmail, adminEmail] } });
    server.close();
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error('Password reset test FAILED:', err);
  process.exit(1);
});
