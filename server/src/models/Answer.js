import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    attempt: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Attempt',
      required: true,
      index: true,
    },
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
      index: true,
    },
    answer: {
      type: mongoose.Schema.Types.Mixed,
    },
    isCorrect: {
      type: Boolean,
    },
    marksAwarded: {
      type: Number,
      default: 0,
    },
    aiFeedback: {
      type: String,
      trim: true,
    },
    gradedBy: {
      type: String,
      enum: ['auto', 'ai', 'instructor'],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    feedback: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

answerSchema.index({ attempt: 1, question: 1 }, { unique: true });

const Answer = mongoose.model('Answer', answerSchema);

export default Answer;
