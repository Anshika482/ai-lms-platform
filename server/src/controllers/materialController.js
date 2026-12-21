import path from 'node:path';
import mongoose from 'mongoose';
import { z } from 'zod';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Material from '../models/Material.js';
import Chunk from '../models/Chunk.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { saveFile, deleteFile, validateFileSignature } from '../services/storageService.js';
import { extractTextFromMaterial } from '../services/extractService.js';
import { generateChunks } from '../services/chunkService.js';

const ALLOWED_TYPES = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const toSafeMaterial = (material) => ({
  id: material._id.toString(),
  course: material.course,
  uploadedBy: material.uploadedBy,
  originalFileName: material.originalFileName,
  storedFileName: material.storedFileName,
  mimeType: material.mimeType,
  fileSize: material.fileSize,
  processingStatus: material.processingStatus,
  createdAt: material.createdAt,
  updatedAt: material.updatedAt,
});

export const uploadMaterial = asyncHandler(async (req, res) => {
  const { courseId } = req.body;

  if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Valid courseId is required',
    });
  }

  const course = await Course.findById(courseId);
  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  if (course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to upload materials to this course',
    });
  }

  if (!req.file) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'A PDF or DOCX file is required',
    });
  }

  const ext = path.extname(req.file.originalname).toLowerCase();
  const expectedMime = ALLOWED_TYPES[ext];

  if (!expectedMime) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Only .pdf and .docx files are allowed',
    });
  }

  if (req.file.mimetype !== expectedMime) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'File MIME type does not match its extension',
    });
  }

  if (!validateFileSignature(req.file.buffer, ext)) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'File content does not match a valid PDF or DOCX signature',
    });
  }

  const { storedFileName, storagePath } = await saveFile(req.file.buffer, ext);

  try {
    const material = await Material.create({
      course: course._id,
      uploadedBy: req.user.id,
      originalFileName: path.basename(req.file.originalname),
      storedFileName,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath,
      processingStatus: 'uploaded',
    });

    return res.status(201).json({
      material: toSafeMaterial(material),
    });
  } catch (error) {
    await deleteFile(storedFileName);
    throw error;
  }
});

export const getCourseMaterials = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation Error',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  const course = await Course.findById(req.params.courseId);
  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  if (req.user.role === 'instructor') {
    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view materials for this course',
      });
    }
  } else {
    if (course.status !== 'published') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Course not found',
      });
    }
    const enrolled = await Enrollment.exists({ course: course._id, student: req.user.id });
    if (!enrolled) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You must be enrolled in this course to access its materials',
      });
    }
  }

  const { page, limit } = parsed.data;
  const filter = { course: course._id };

  const [materials, total] = await Promise.all([
    Material.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Material.countDocuments(filter),
  ]);

  return res.status(200).json({
    materials: materials.map(toSafeMaterial),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getMaterialById = asyncHandler(async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Material not found',
    });
  }

  const course = await Course.findById(material.course);
  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  if (req.user.role === 'instructor') {
    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view this material',
      });
    }
  } else {
    if (course.status !== 'published') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Material not found',
      });
    }
    const enrolled = await Enrollment.exists({ course: course._id, student: req.user.id });
    if (!enrolled) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You must be enrolled in this course to access this material',
      });
    }
  }

  return res.status(200).json({
    material: toSafeMaterial(material),
  });
});

export const deleteMaterial = asyncHandler(async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Material not found',
    });
  }

  const course = await Course.findById(material.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to delete this material',
    });
  }

  await Chunk.deleteMany({ material: material._id });
  await deleteFile(material.storedFileName);
  await material.deleteOne();

  return res.status(200).json({
    message: 'Material deleted successfully',
  });
});

export const processMaterial = asyncHandler(async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Material not found',
    });
  }

  const course = await Course.findById(material.course);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to process this material',
    });
  }

  const locked = await Material.findOneAndUpdate(
    { _id: material._id, processingStatus: { $ne: 'processing' } },
    { $set: { processingStatus: 'processing' }, $unset: { processingError: 1 } },
    { new: true }
  );

  if (!locked) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Material is already being processed',
    });
  }

  const previousChunks = await Chunk.find({ material: locked._id }).lean();

  try {
    const extracted = await extractTextFromMaterial(locked);
    const chunks = generateChunks(extracted, {
      materialId: locked._id,
      courseId: locked.course,
    });

    await Chunk.deleteMany({ material: locked._id });
    if (chunks.length > 0) {
      await Chunk.insertMany(chunks);
    }

    locked.processingStatus = 'completed';
    locked.processingError = undefined;
    await locked.save();

    return res.status(200).json({
      material: toSafeMaterial(locked),
      totalChunks: chunks.length,
    });
  } catch (error) {
    await Chunk.deleteMany({ material: locked._id });
    if (previousChunks.length > 0) {
      await Chunk.insertMany(
        previousChunks.map(({ _id, __v, createdAt, updatedAt, ...rest }) => rest)
      );
    }

    const safeMessage = error.message?.startsWith('Failed to extract') ||
      error.message?.startsWith('No extractable text') ||
      error.message?.startsWith('Unsupported material')
      ? error.message
      : 'Material processing failed';

    locked.processingStatus = 'failed';
    locked.processingError = safeMessage;
    await locked.save();

    return res.status(422).json({
      error: 'Processing Failed',
      message: safeMessage,
      processingStatus: locked.processingStatus,
    });
  }
});

export const getProcessingStatus = asyncHandler(async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Material not found',
    });
  }

  const course = await Course.findById(material.course);
  if (!course) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Course not found',
    });
  }

  if (req.user.role === 'instructor') {
    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view this material status',
      });
    }
  } else {
    if (course.status !== 'published') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Material not found',
      });
    }
    const enrolled = await Enrollment.exists({ course: course._id, student: req.user.id });
    if (!enrolled) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You must be enrolled in this course to view this material status',
      });
    }
  }

  const totalChunks = await Chunk.countDocuments({ material: material._id });

  return res.status(200).json({
    processingStatus: material.processingStatus,
    totalChunks,
    ...(material.processingError ? { errorMessage: material.processingError } : {}),
  });
});
