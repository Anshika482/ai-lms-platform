import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Material from '../src/models/Material.js';
import Enrollment from '../src/models/Enrollment.js';

const PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
const DOCX_BYTES = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);

const uploadFileRequest = async (baseUrl, token, courseId, filename, mimeType, buffer) => {
  const form = new FormData();
  if (courseId !== undefined) form.append('courseId', courseId);
  const blob = new Blob([buffer], { type: mimeType });
  form.append('file', blob, filename);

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
  const createdEnrollmentIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/materials`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst 1', email: `p5-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst 2', email: `p5-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const student = await User.create({ name: 'Student 1', email: `p5-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, student.email);

    const token1 = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const token2 = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stuToken = jwt.sign({ sub: student._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const draftCourse = await Course.create({ title: `Draft ${tag}`, description: 'Draft', instructor: inst1._id, status: 'draft' });
    const pubCourse = await Course.create({ title: `Pub ${tag}`, description: 'Pub', instructor: inst1._id, status: 'published' });
    createdCourseIds.push(draftCourse._id, pubCourse._id);

    // 1. Instructor uploads valid PDF
    const pdfRes = await uploadFileRequest(baseUrl, token1, pubCourse._id.toString(), 'lecture.pdf', 'application/pdf', PDF_BYTES);
    assert.equal(pdfRes.status, 201);
    const pdfMat = (await pdfRes.json()).material;
    createdMaterialIds.push(pdfMat.id);
    assert.equal(pdfMat.storagePath, undefined);
    console.log('1. Instructor uploads valid PDF (201) & storagePath omitted: PASS');

    // 2. Instructor uploads valid DOCX
    const docxMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const docxRes = await uploadFileRequest(baseUrl, token1, pubCourse._id.toString(), 'notes.docx', docxMime, DOCX_BYTES);
    assert.equal(docxRes.status, 201);
    const docxMat = (await docxRes.json()).material;
    createdMaterialIds.push(docxMat.id);
    console.log('2. Instructor uploads valid DOCX (201): PASS');

    // 3. Student cannot upload (403)
    const stuUp = await uploadFileRequest(baseUrl, stuToken, pubCourse._id.toString(), 'hack.pdf', 'application/pdf', PDF_BYTES);
    assert.equal(stuUp.status, 403);
    console.log('3. Student cannot upload (403): PASS');

    // 4. Instructor cannot upload to another instructor's course (403)
    const otherUp = await uploadFileRequest(baseUrl, token2, pubCourse._id.toString(), 'other.pdf', 'application/pdf', PDF_BYTES);
    assert.equal(otherUp.status, 403);
    console.log('4. Instructor cannot upload to another instructor course (403): PASS');

    // 5. Invalid extension rejected (400)
    const badExt = await uploadFileRequest(baseUrl, token1, pubCourse._id.toString(), 'script.exe', 'application/pdf', PDF_BYTES);
    assert.equal(badExt.status, 400);
    console.log('5. Invalid extension rejected (400): PASS');

    // 6. Incorrect MIME type rejected (400)
    const badMime = await uploadFileRequest(baseUrl, token1, pubCourse._id.toString(), 'fake.pdf', 'text/plain', PDF_BYTES);
    assert.equal(badMime.status, 400);
    console.log('6. Incorrect MIME type rejected (400): PASS');

    // 7. Oversized file rejected (400)
    const bigBuf = Buffer.alloc(env.maxFileSizeBytes + 1024, 0x41);
    const bigRes = await uploadFileRequest(baseUrl, token1, pubCourse._id.toString(), 'big.pdf', 'application/pdf', bigBuf);
    assert.equal(bigRes.status, 400);
    console.log('7. Oversized file rejected (400): PASS');

    // 8. Invalid course ID rejected (400)
    const badCourse = await uploadFileRequest(baseUrl, token1, 'invalid-id', 'lecture.pdf', 'application/pdf', PDF_BYTES);
    assert.equal(badCourse.status, 400);
    console.log('8. Invalid course ID rejected (400): PASS');

    // 9. Unauthorized user cannot list materials (401)
    const unauthList = await fetch(`${baseUrl}/course/${pubCourse._id}`);
    assert.equal(unauthList.status, 401);
    console.log('9. Unauthorized user cannot list materials (401): PASS');

    // 10. Student cannot access materials from unpublished course (404)
    const stuUnpub = await fetch(`${baseUrl}/course/${draftCourse._id}`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuUnpub.status, 404);
    console.log('10. Student cannot access unpublished course materials (404): PASS');

    // 11. Student cannot access published course materials without enrollment (403)
    const stuNoEnroll = await fetch(`${baseUrl}/course/${pubCourse._id}`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuNoEnroll.status, 403);
    console.log('11. Student cannot access materials without enrollment (403): PASS');

    // 12. Instructor can list own course materials (200) & storagePath never exposed
    const instList = await fetch(`${baseUrl}/course/${pubCourse._id}`, { headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(instList.status, 200);
    const instListBody = await instList.json();
    assert.equal(instListBody.materials.length, 2);
    assert.equal(instListBody.materials[0].storagePath, undefined);
    console.log('12. Instructor lists own materials (200) & storagePath omitted: PASS');

    // 13 & 14. Instructor deletes own material -> removes private file and metadata
    const privateFilePath = path.join(env.uploadDir, pdfMat.storedFileName);
    await fs.access(privateFilePath);
    const delRes = await fetch(`${baseUrl}/${pdfMat.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(delRes.status, 200);
    await assert.rejects(() => fs.access(privateFilePath));
    assert.equal(await Material.findById(pdfMat.id), null);
    console.log('13. Instructor deletes material & private file/metadata removed: PASS');

    // Clean up remaining docx file via DELETE endpoint
    const delDocx = await fetch(`${baseUrl}/${docxMat.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(delDocx.status, 200);
    console.log('14. Remaining test material cleaned up via DELETE: PASS');
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Enrollment.deleteMany({ _id: { $in: createdEnrollmentIds } }),
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 5 test records');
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
  console.error('Phase 5 test FAILED:', err);
  process.exit(1);
});
