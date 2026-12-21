import Course from '../models/Course.js';
import Material from '../models/Material.js';
import Chunk from '../models/Chunk.js';
import Question from '../models/Question.js';

const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const VALID_TYPES = new Set(['mcq', 'true_false', 'short_answer']);

export const normalizeQuestionText = (text) =>
  String(text || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

export const validateQuestionContent = (question) => {
  const errors = [];

  if (!question || typeof question !== 'object') {
    return { valid: false, errors: ['Question payload is required'] };
  }

  const questionText = typeof question.questionText === 'string' ? question.questionText.trim() : '';
  if (!questionText) {
    errors.push('Question text must not be empty');
  }

  if (!VALID_TYPES.has(question.questionType)) {
    errors.push('Question type must be mcq, true_false, or short_answer');
  }

  const difficulty = question.difficulty || 'medium';
  if (!VALID_DIFFICULTIES.has(difficulty)) {
    errors.push('Difficulty must be easy, medium, or hard');
  }

  if (question.explanation !== undefined && typeof question.explanation !== 'string') {
    errors.push('Explanation must be a valid string');
  }

  if (question.questionType === 'mcq') {
    const options = Array.isArray(question.options)
      ? question.options.map((o) => (typeof o === 'string' ? o.trim() : ''))
      : [];

    if (options.length < 2) {
      errors.push('MCQ must have at least 2 options');
    }
    if (options.some((o) => !o)) {
      errors.push('Every MCQ option must be non-empty');
    }
    const uniqueOptions = new Set(options.map((o) => o.toLowerCase()));
    if (uniqueOptions.size !== options.length) {
      errors.push('MCQ options must not contain duplicates');
    }
    const answerStr = typeof question.correctAnswer === 'string' ? question.correctAnswer.trim() : '';
    const matchCount = options.filter((o) => o === answerStr).length;
    if (!answerStr || matchCount !== 1) {
      errors.push('MCQ correctAnswer must match exactly one option');
    }
  } else if (question.questionType === 'true_false') {
    if (typeof question.correctAnswer !== 'boolean') {
      errors.push('True/false correctAnswer must be a boolean');
    }
  } else if (question.questionType === 'short_answer') {
    if (typeof question.correctAnswer !== 'string' || !question.correctAnswer.trim()) {
      errors.push('Short-answer correctAnswer must be a non-empty string');
    }
  }

  return { valid: errors.length === 0, errors };
};

export const verifyQuestionSource = async ({ courseId, materialId, sourceChunkId }) => {
  const errors = [];

  const course = await Course.findById(courseId);
  if (!course) {
    errors.push('Course does not exist');
    return { valid: false, errors };
  }

  if (materialId) {
    const material = await Material.findById(materialId);
    if (!material || material.course.toString() !== course._id.toString()) {
      errors.push('Material does not belong to the specified course');
      return { valid: false, errors };
    }
  }

  if (sourceChunkId) {
    const chunk = await Chunk.findById(sourceChunkId);
    if (!chunk) {
      errors.push('Source chunk does not exist');
      return { valid: false, errors };
    }
    if (chunk.course.toString() !== course._id.toString()) {
      errors.push('Source chunk does not belong to the specified course');
    }
    if (materialId && chunk.material.toString() !== materialId.toString()) {
      errors.push('Source chunk does not belong to the specified material');
    }
  }

  return { valid: errors.length === 0, errors };
};

export const checkDuplicateQuestion = async ({ courseId, questionText, excludeQuestionId }) => {
  const normalized = normalizeQuestionText(questionText);
  if (!normalized) return false;

  const filter = { course: courseId };
  if (excludeQuestionId) {
    filter._id = { $ne: excludeQuestionId };
  }

  const existing = await Question.find(filter).select('questionText').lean();
  return existing.some((q) => normalizeQuestionText(q.questionText) === normalized);
};

export const validateQuestionForApproval = async (question) => {
  const contentCheck = validateQuestionContent(question);
  const errors = [...contentCheck.errors];

  const sourceCheck = await verifyQuestionSource({
    courseId: question.course,
    materialId: question.material,
    sourceChunkId: question.sourceChunk,
  });
  errors.push(...sourceCheck.errors);

  const isDuplicate = await checkDuplicateQuestion({
    courseId: question.course,
    questionText: question.questionText,
    excludeQuestionId: question._id,
  });
  if (isDuplicate) {
    errors.push('Duplicate question detected in this course');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};
