import mongoose from 'mongoose';

const attemptEventSchema = new mongoose.Schema(
  {
    attempt: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Attempt',
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
    },
    eventData: {
      type: mongoose.Schema.Types.Mixed,
    },
    occurredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const AttemptEvent = mongoose.model('AttemptEvent', attemptEventSchema);

export default AttemptEvent;
