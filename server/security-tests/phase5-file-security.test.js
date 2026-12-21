import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Material from '../src/models/Material.js';
import { resolveSafePath } from '../src/services/storageService.js';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const VALID_DOCX = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from('[Content_Types].xml word/document.xml'),
]);
const ARBITRARY_ZIP = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from('random.txt'),
]);
const CORRUPTED_DOCX = Buffer.from('NOT_A_ZIP_OR_DOCX');
const INVALID_PDF = Buffer.from('NOT_A_PDF_FILE');

const uploadRequest = async (baseUrl, token, courseId, filename, mimeType, buffer) => {
  const form = new FormData();
  form.append('courseId', courseId);
  form.append('file', new Blob([buffer], { type: mimeType }), filename);
  return fetch(`${baseUrl}/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
};

const run = async () => {
  const tag = Date.now();
  const createdEmails = [];
  const createdCourseIds = [];
  const createdMaterialIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/materials`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst 1', email: `p5s-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst 2', email: `p5s-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const student = await User.create({ name: 'Stu 1', email: `p5s-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, student.email);

    const token1 = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const token2 = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stuToken = jwt.sign({ sub: student._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const course1 = await Course.create({ title: `SecCourse1 ${tag}`, description: 'C1', instructor: inst1._id, status: 'published' });
    const course2 = await Course.create({ title: `SecCourse2 ${tag}`, description: 'C2', instructor: inst2._id, status: 'published' });
    createdCourseIds.push(course1._id, course2._id);

    // 1. Valid DOCX package accepted
    const validDocxRes = await uploadRequest(baseUrl, token1, course1._id.toString(), 'valid.docx', DOCX_MIME, VALID_DOCX);
    assert.equal(validDocxRes.status, 201);
    const validMat = (await validDocxRes.json()).material;
    createdMaterialIds.push(validMat.id);
    console.log('1. Valid DOCX package accepted (201): PASS');

    // 2. Arbitrary ZIP renamed to DOCX rejected
    const zipRes = await uploadRequest(baseUrl, token1, course1._id.toString(), 'fake.docx', DOCX_MIME, ARBITRARY_ZIP);
    assert.equal(zipRes.status, 400);
    console.log('2. Arbitrary ZIP renamed to DOCX rejected (400): PASS');

    // 3. Corrupted DOCX rejected
    const corruptRes = await uploadRequest(baseUrl, token1, course1._id.toString(), 'corrupt.docx', DOCX_MIME, CORRUPTED_DOCX);
    assert.equal(corruptRes.status, 400);
    console.log('3. Corrupted DOCX rejected (400): PASS');

    // 4. Invalid PDF signature rejected
    const badPdfRes = await uploadRequest(baseUrl, token1, course1._id.toString(), 'bad.pdf', 'application/pdf', INVALID_PDF);
    assert.equal(badPdfRes.status, 400);
    console.log('4. Invalid PDF signature rejected (400): PASS');

    // 5 & 6. Student cannot view material without enrollment (403)
    const stuMatRes = await fetch(`${baseUrl}/${validMat.id}`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuMatRes.status, 403);
    console.log('5. Student cannot view material without enrollment (403): PASS');

    // 7 & 8. Another instructor cannot access instructor's material (403)
    const otherInstRes = await fetch(`${baseUrl}/${validMat.id}`, { headers: { Authorization: `Bearer ${token2}` } });
    assert.equal(otherInstRes.status, 403);
    console.log('6. Another instructor blocked from material detail (403): PASS');

    // 9. Path traversal attempt rejected
    assert.throws(() => resolveSafePath('../etc/passwd'), /Invalid storage path/);
    assert.throws(() => resolveSafePath('..\\secret.txt'), /Invalid storage path/);
    console.log('7. Path traversal attempt rejected: PASS');

    // Clean up validMat via DELETE
    const delRes = await fetch(`${baseUrl}/${validMat.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(delRes.status, 200);
    console.log('8. Cleanup via DELETE: PASS');
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 5 security test records');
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
  console.error('Phase 5 security test FAILED:', err);
  process.exit(1);
});
