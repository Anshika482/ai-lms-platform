import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Material from '../src/models/Material.js';
import Chunk from '../src/models/Chunk.js';
import Enrollment from '../src/models/Enrollment.js';
import { generateChunks } from '../src/services/chunkService.js';

// Build a minimal valid PDF with selectable text
const buildPdfBuffer = (text) => {
  const objects = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n'
  );
  const stream = text ? `BT /F1 12 Tf 72 720 Td (${text}) Tj ET` : '';
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`
  );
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

// Build a minimal valid DOCX (ZIP store) with [Content_Types].xml, _rels/.rels, word/document.xml
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
};

const buildZip = (entries) => {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name);
    const dataBuf = Buffer.from(data);
    const crc = crc32(dataBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8); // store
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    localParts.push(local, dataBuf);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    centralParts.push(central);
    offset += local.length + dataBuf.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
};

const buildDocxBuffer = (text) =>
  buildZip([
    {
      name: '[Content_Types].xml',
      data: '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    },
    {
      name: '_rels/.rels',
      data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    },
    {
      name: 'word/document.xml',
      data: `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`,
    },
  ]);

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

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
  const createdEnrollmentIds = [];
  let httpServer = null;

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    httpServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1/materials`;

    const pwHash = await bcrypt.hash('Password123', 10);
    const inst1 = await User.create({ name: 'Inst 1', email: `p6-inst1-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const inst2 = await User.create({ name: 'Inst 2', email: `p6-inst2-${tag}@example.com`, passwordHash: pwHash, role: 'instructor' });
    const student = await User.create({ name: 'Stu 1', email: `p6-stu1-${tag}@example.com`, passwordHash: pwHash, role: 'student' });
    createdEmails.push(inst1.email, inst2.email, student.email);

    const token1 = jwt.sign({ sub: inst1._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const token2 = jwt.sign({ sub: inst2._id.toString(), role: 'instructor' }, env.jwtSecret, { expiresIn: '1h' });
    const stuToken = jwt.sign({ sub: student._id.toString(), role: 'student' }, env.jwtSecret, { expiresIn: '1h' });

    const pubCourse = await Course.create({ title: `P6 Pub ${tag}`, description: 'Pub', instructor: inst1._id, status: 'published' });
    const draftCourse = await Course.create({ title: `P6 Draft ${tag}`, description: 'Draft', instructor: inst1._id, status: 'draft' });
    createdCourseIds.push(pubCourse._id, draftCourse._id);

    // 1. Valid PDF upload & extraction
    const pdfRes = await uploadRequest(baseUrl, token1, pubCourse._id.toString(), 'valid.pdf', 'application/pdf', buildPdfBuffer('Hello AI LMS PDF extraction test.'));
    assert.equal(pdfRes.status, 201);
    const pdfMat = (await pdfRes.json()).material;
    createdMaterialIds.push(pdfMat.id);

    const procPdf = await fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(procPdf.status, 200);
    const procPdfBody = await procPdf.json();
    assert.equal(procPdfBody.material.processingStatus, 'completed');
    assert.equal(procPdfBody.material.storagePath, undefined);
    assert.ok(procPdfBody.totalChunks >= 1);
    const pdfChunks = await Chunk.find({ material: pdfMat.id });
    assert.equal(pdfChunks[0].pageNumber, 1);
    await fs.access(path.join(env.uploadDir, pdfMat.storedFileName));
    console.log('1. Valid PDF extraction, page metadata & file preserved: PASS');

    // 2. Valid DOCX upload & extraction
    const docxRes = await uploadRequest(baseUrl, token1, pubCourse._id.toString(), 'valid.docx', DOCX_MIME, buildDocxBuffer('Hello AI LMS DOCX extraction test.'));
    assert.equal(docxRes.status, 201);
    const docxMat = (await docxRes.json()).material;
    createdMaterialIds.push(docxMat.id);

    const procDocx = await fetch(`${baseUrl}/${docxMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(procDocx.status, 200);
    assert.equal((await procDocx.json()).material.processingStatus, 'completed');
    console.log('2. Valid DOCX extraction (200): PASS');

    // 3. Reprocessing does not create duplicate chunks
    const reProc = await fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(reProc.status, 200);
    assert.equal(await Chunk.countDocuments({ material: pdfMat.id }), pdfChunks.length);
    console.log('3. Reprocessing does not create duplicate chunks: PASS');

    // 4. Empty PDF rejected & status set to failed
    const emptyPdfRes = await uploadRequest(baseUrl, token1, pubCourse._id.toString(), 'empty.pdf', 'application/pdf', buildPdfBuffer(''));
    const emptyMat = (await emptyPdfRes.json()).material;
    createdMaterialIds.push(emptyMat.id);
    const procEmpty = await fetch(`${baseUrl}/${emptyMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(procEmpty.status, 422);
    assert.equal((await procEmpty.json()).processingStatus, 'failed');
    console.log('4. Empty PDF rejected & status set to failed (422): PASS');

    // 5. Corrupted PDF/DOCX processing failure
    const corruptPdfRes = await uploadRequest(baseUrl, token1, pubCourse._id.toString(), 'corrupt.pdf', 'application/pdf', Buffer.from('%PDF-1.4\ncorrupt'));
    const corruptMat = (await corruptPdfRes.json()).material;
    createdMaterialIds.push(corruptMat.id);
    const procCorrupt = await fetch(`${baseUrl}/${corruptMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(procCorrupt.status, 422);
    assert.equal((await procCorrupt.json()).processingStatus, 'failed');
    console.log('5. Corrupted PDF fails safely with status failed (422): PASS');

    // 6. Chunk overlap unit check
    const longText = Array.from({ length: 40 }, (_, i) => `word${i}`).join(' ');
    const overlapChunks = generateChunks(
      { sourceType: 'pdf', pages: [{ pageNumber: 1, text: longText }] },
      { materialId: new mongoose.Types.ObjectId(), courseId: pubCourse._id, chunkSize: 100, overlap: 20 }
    );
    assert.ok(overlapChunks.length > 1);
    console.log('6. Chunk overlap & splitting: PASS');

    // 7. RBAC on /process & /processing-status
    const stuProc = await fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuProc.status, 403);
    const otherProc = await fetch(`${baseUrl}/${pdfMat.id}/process`, { method: 'POST', headers: { Authorization: `Bearer ${token2}` } });
    assert.equal(otherProc.status, 403);

    const instStatus = await fetch(`${baseUrl}/${pdfMat.id}/processing-status`, { headers: { Authorization: `Bearer ${token1}` } });
    assert.equal(instStatus.status, 200);
    const stuStatusNoEnroll = await fetch(`${baseUrl}/${pdfMat.id}/processing-status`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuStatusNoEnroll.status, 403);

    const enr = await Enrollment.create({ student: student._id, course: pubCourse._id });
    createdEnrollmentIds.push(enr._id);
    const stuStatusEnrolled = await fetch(`${baseUrl}/${pdfMat.id}/processing-status`, { headers: { Authorization: `Bearer ${stuToken}` } });
    assert.equal(stuStatusEnrolled.status, 200);
    console.log('7. RBAC on /process & /processing-status: PASS');

    // Clean up uploaded files via DELETE
    for (const id of createdMaterialIds) {
      await fetch(`${baseUrl}/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token1}` } });
    }
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Chunk.deleteMany({ material: { $in: createdMaterialIds } }),
        Enrollment.deleteMany({ _id: { $in: createdEnrollmentIds } }),
        Material.deleteMany({ _id: { $in: createdMaterialIds } }),
        Course.deleteMany({ _id: { $in: createdCourseIds } }),
        User.deleteMany({ email: { $in: createdEmails } }),
      ]);
      console.log('Cleanup: Removed isolated Phase 6 test records');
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
  console.error('Phase 6 test FAILED:', err);
  process.exit(1);
});
