import mongoose from 'mongoose';

const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return res.status(400).json({
      error: 'Validation Error',
      message: `Invalid ${paramName} parameter`,
    });
  }
  return next();
};

export default validateObjectId;
