import multer from 'multer';
import env from '../config/env.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileSizeBytes,
  },
});

export const uploadSingleFile = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'Validation Error',
        message: `File size exceeds the ${Math.round(env.maxFileSizeBytes / (1024 * 1024))} MB limit`,
      });
    }

    return res.status(400).json({
      error: 'Upload Error',
      message: err.message || 'Invalid file upload',
    });
  });
};
