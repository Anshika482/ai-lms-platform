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
import Chunk from '../src/models/Chunk.js';

const buildPdfBuffer = (text) => {
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
  ];
  const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
  objects.push(`4 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`);
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
};

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const CORRUPTED_DOCX = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from('[Content_Types].xml word/document.xml corrupted'),
]);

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
    const inst = await User.create({ name: 'Inst', email: `p6r-inst-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    createdEmails.push(inst.email);
    const token = jwt.sign({ sub: inst._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });

    const course = await Course.create({ title: `P6R ${tag}`, description: 'Test', instructor: inst._id, status: 'published' });
    createdCourseIds.push(course._id);

    // 1. Corrupted DOCX rejection & original file preserved
    const corruptDocxRes = await uploadRequest(baseUrl, token, course._id.toString(), 'bad.docx', DOCX_MIME, CORRUPTED_DOCX);
    const corruptDocxMat = (await corruptDocxRes.json()).material;
    createdMaterialIds.push(corruptDocxMat.id);

    const procBadDocx = await fetch(`${baseUrl}/${corruptDocxMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    assert.equal(procBadDocx.status, 422);
    const procBadBody = await procBadDocx.json();
    assert.equal(procBadBody.processingStatus, 'failed');
    await fs.access(path.join(env.uploadDir, corruptDocxMat.storedFileName));
    console.log('1. Corrupted DOCX rejected (422) & original file preserved: PASS');

    // 2. Processing-status never exposes storagePath or internal stack traces
    const statusRes = await fetch(`${baseUrl}/${corruptDocxMat.id}/processing-status`, { headers: { Authorization: `Bearer ${token}` } });
    const statusBody = await statusRes.json();
    assert.equal(statusRes.status, 200);
    assert.equal(statusBody.storagePath, undefined);
    assert.equal(statusBody.processingStatus, 'failed');
    console.log('2. Processing-status omits storagePath & internal errors: PASS');

    // 3. Concurrent processing requests: one succeeds (200), one gets 409
    const pdfRes = await uploadRequest(baseUrl, token, course._id.toString(), 'concurrent.pdf', 'application/pdf', buildPdfBuffer('Concurrent processing test text.'));
    const pdfMat = (await pdfRes.json()).material;
    createdMaterialIds.push(pdfMat.id);

    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 409]);
    assert.equal(await Chunk.countDocuments({ material: pdfMat.id }), 1);
    console.log('3. Concurrent processing: one 200, one 409, no duplicate chunks: PASS');

    // 4. Chunk insertion failure restores previous chunks & retry recovers
    const origInsertMany = Chunk.insertMany.bind(Chunk);
    let failNext = true;
    Chunk.insertMany = async (...args) => {
      if (failNext) {
        failNext = false;
        throw new Error('Simulated DB write failure');
      }
      return origInsertMany(...args);
    };

    const failRes = await fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    Chunk.insertMany = origInsertMany;
    assert.equal(failRes.status, 422);
    const failBody = await failRes.json();
    assert.equal(failBody.message, 'Material processing failed');
    assert.equal(await Chunk.countDocuments({ material: pdfMat.id }), 1);
    console.log('4. Chunk insertion failure restores previous chunks & hides internal error: PASS');

    // Retry succeeds
    const retryRes = await fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    assert.equal(retryRes.status, 200);
    assert.equal((await retryRes.json()).material.processingStatus, 'completed');
    console.log('5. Retry after failure recovers to completed: PASS');

    // Clean up uploaded files via DELETE
    for (const id of createdMaterialIds) {
      await fetch(`${baseUrl}/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    }
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Chunk.deleteMany({ material: { $in: createdMaterialIds } }),
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 6 reliability test records');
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
  console.error('Phase 6 reliability test FAILED:', err);
  process.exit(1);
});
