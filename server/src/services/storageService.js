import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import env from '../config/env.js';

const PDF_MAGIC = Buffer.from('%PDF-');
const DOCX_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // ZIP/DOCX PK\x03\x04

export const ensureUploadDir = async () => {
  await fs.mkdir(env.uploadDir, { recursive: true });
};

export const resolveSafePath = (storedFileName) => {
  if (
    !storedFileName ||
    typeof storedFileName !== 'string' ||
    storedFileName.includes('..') ||
    storedFileName.includes('/') ||
    storedFileName.includes('\\')
  ) {
    throw new Error('Invalid storage path');
  }

  const baseDir = path.resolve(env.uploadDir);
  const targetPath = path.resolve(baseDir, storedFileName);

  if (!targetPath.startsWith(`${baseDir}${path.sep}`)) {
    throw new Error('Invalid storage path');
  }

  return targetPath;
};

export const validateFileSignature = (buffer, ext) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return false;
  }

  if (ext === '.pdf') {
    return buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);
  }

  if (ext === '.docx') {
    const isZip = buffer.subarray(0, DOCX_MAGIC.length).equals(DOCX_MAGIC);
    if (!isZip) return false;
    return (
      buffer.includes('[Content_Types].xml') &&
      buffer.includes('word/document.xml')
    );
  }

  return false;
};

export const saveFile = async (buffer, ext) => {
  await ensureUploadDir();
  const storedFileName = `${crypto.randomUUID()}${ext}`;
  const storagePath = resolveSafePath(storedFileName);
  await fs.writeFile(storagePath, buffer);
  return { storedFileName, storagePath };
};

export const readFile = async (storedFileName) => {
  const storagePath = resolveSafePath(storedFileName);
  return fs.readFile(storagePath);
};

export const deleteFile = async (storedFileName) => {
  if (!storedFileName) return;
  try {
    const storagePath = resolveSafePath(storedFileName);
    await fs.unlink(storagePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
};
