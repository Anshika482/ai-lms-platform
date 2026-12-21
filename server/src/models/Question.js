import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Material',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedText: {
      type: String,
      select: false,
    },
    questionType: {
      type: String,
      enum: ['mcq', 'true_false', 'short_answer'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    options: {
      type: [String],
      default: [],
    },
    correctAnswer: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      select: false,
    },
    explanation: {
      type: String,
      trim: true,
    },
    sourceChunk: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chunk',
    },
    validationStatus: {
      type: String,
      enum: ['pending', 'supported', 'not_supported', 'needs_review'],
      default: 'pending',
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.pre('save', function (next) {
  if (this.isModified('questionText') || !this.normalizedText) {
    this.normalizedText = String(this.questionText || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }
  next();
});

questionSchema.index(
  { course: 1, normalizedText: 1 },
  {
    unique: true,
    partialFilterExpression: { approvalStatus: 'approved', normalizedText: { $type: 'string' } },
  }
);

const Question = mongoose.model('Question', questionSchema);

export default Question;
