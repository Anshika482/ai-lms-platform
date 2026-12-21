import Enrollment from '../models/Enrollment.js';
import Progress from '../models/Progress.js';
import Material from '../models/Material.js';
import Quiz from '../models/Quiz.js';
import asyncHandler from '../middleware/asyncHandler.js';

export const getStudentProgress = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user.id }).populate('course', 'title status');

  const progressDocs = await Progress.find({ student: req.user.id });
  const progressMap = new Map(progressDocs.map((p) => [p.course.toString(), p]));

  const items = await Promise.all(
    enrollments.map(async (enr) => {
      const courseId = enr.course?._id;
      if (!courseId) return null;

      const [totalMaterials, totalQuizzes] = await Promise.all([
        Material.countDocuments({ course: courseId }),
        Quiz.countDocuments({ course: courseId, status: 'published' }),
      ]);

      const prog = progressMap.get(courseId.toString());
      const completedMaterials = prog ? prog.completedMaterials.length : 0;
      const completedQuizzes = prog ? prog.completedQuizzes.length : 0;
      const totalItems = totalMaterials + totalQuizzes;
      const completedItems = completedMaterials + completedQuizzes;
      const completionPercentage =
        totalItems > 0 ? Math.min(100, Math.round((completedItems / totalItems) * 10000) / 100) : 0;

      return {
        courseId: courseId.toString(),
        courseTitle: enr.course.title,
        completedMaterials,
        totalMaterials,
        completedQuizzes,
        totalQuizzes,
        completionPercentage,
        averageScore: prog ? prog.averageScore : 0,
      };
    })
  );

  return res.status(200).json({
    progress: items.filter(Boolean),
  });
});
