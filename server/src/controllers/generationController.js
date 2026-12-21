import mongoose from 'mongoose';
import { z } from 'zod';
import Course from '../models/Course.js';
import Material from '../models/Material.js';
import Chunk from '../models/Chunk.js';
import Question from '../models/Question.js';
import GenerationJob from '../models/GenerationJob.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { generateQuestionsFromChunks } from '../services/aiService.js';

export const generateQuestionsSchema = z
  .object({
    courseId: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid courseId'),
    materialId: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid materialId'),
    questionCount: z.number().int().min(1, 'Minimum 1 question').max(20, 'Maximum 20 questions'),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    questionType: z.enum(['mcq', 'true_false', 'short_answer']),
    topic: z.string().trim().max(200).optional(),
  })
  .strict();

const MAX_CHUNKS_PER_REQUEST = 15;

const toSafeQuestion = (q) => ({
  id: q._id.toString(),
  course: q.course,
  material: q.material,
  questionText: q.questionText,
  questionType: q.questionType,
  difficulty: q.difficulty,
  options: q.options,
  explanation: q.explanation,
  sourceChunk: q.sourceChunk,
  validationStatus: q.validationStatus,
  approvalStatus: q.approvalStatus,
  createdAt: q.createdAt,
});

export const generateQuestions = asyncHandler(async (req, res) => {
  const { courseId, materialId, questionCount, difficulty, questionType, topic } = req.body;

  const course = await Course.findById(courseId);
  if (!course) {
    return res.status(404).json({ error: 'Not Found', message: 'Course not found' });
  }

  if (course.instructor.toString() !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have permission to generate questions for this course',
    });
  }

  const material = await Material.findById(materialId);
  if (!material || material.course.toString() !== course._id.toString()) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'Material not found in the specified course',
    });
  }

  if (material.processingStatus !== 'completed') {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Material must be processed before generating questions',
    });
  }

  const chunks = await Chunk.find({ material: material._id })
    .sort({ chunkIndex: 1 })
    .limit(MAX_CHUNKS_PER_REQUEST);

  if (chunks.length === 0) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'No chunks available for this material',
    });
  }

  const job = await GenerationJob.create({
    material: material._id,
    course: course._id,
    requestedBy: req.user.id,
    status: 'generating',
    progress: 10,
    settings: { questionCount, difficulty, questionType, ...(topic ? { topic } : {}) },
  });

  try {
    const generated = await generateQuestionsFromChunks(
      { chunks, questionCount, difficulty, questionType, topic },
      { generateFn: req.app.locals.aiGenerateFn }
    );

    job.status = 'validating';
    job.progress = 70;
    await job.save();

    const docs = generated.map((item) => ({
      course: course._id,
      material: material._id,
      createdBy: req.user.id,
      questionText: item.questionText,
      questionType: item.questionType,
      difficulty,
      options: item.options,
      correctAnswer: item.correctAnswer,
      explanation: item.explanation,
      sourceChunk: item.sourceChunk,
      validationStatus: 'pending',
      approvalStatus: 'pending',
    }));

    const savedQuestions = await Question.insertMany(docs);

    job.status = 'completed';
    job.progress = 100;
    job.generatedCount = savedQuestions.length;
    await job.save();

    return res.status(201).json({
      jobId: job._id.toString(),
      status: job.status,
      generatedCount: savedQuestions.length,
      questions: savedQuestions.map(toSafeQuestion),
    });
  } catch (error) {
    job.status = 'failed';
    job.errorMessage = error.message || 'Question generation failed';
    await job.save();

    return res.status(502).json({
      error: 'Generation Failed',
      message: job.errorMessage,
      jobId: job._id.toString(),
    });
  }
});
