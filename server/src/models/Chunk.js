import mongoose from 'mongoose';

const chunkSchema = new mongoose.Schema(
  {
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Material',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    sourceType: {
      type: String,
      enum: ['pdf', 'docx'],
      required: true,
    },
    pageNumber: {
      type: Number,
    },
    sectionReference: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

chunkSchema.index({ material: 1, chunkIndex: 1 }, { unique: true });

const Chunk = mongoose.model('Chunk', chunkSchema);

export default Chunk;
