import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';

export const enrollStudentInPublishedCourses = async (studentId) => {
  const publishedCourses = await Course.find({ status: 'published' }).select('_id').lean();
  if (publishedCourses.length === 0) return { upsertedCount: 0 };

  const ops = publishedCourses.map((course) => ({
    updateOne: {
      filter: { student: studentId, course: course._id },
      update: {
        $setOnInsert: {
          student: studentId,
          course: course._id,
          status: 'active',
        },
      },
      upsert: true,
    },
  }));

  const result = await Enrollment.bulkWrite(ops, { ordered: false });
  return { upsertedCount: result.upsertedCount || 0 };
};

export const enrollEligibleStudentsInCourse = async (courseId) => {
  const eligibleStudents = await User.find({
    role: 'student',
    isActive: true,
    approvalStatus: 'approved',
  })
    .select('_id')
    .lean();

  if (eligibleStudents.length === 0) return { upsertedCount: 0 };

  const ops = eligibleStudents.map((student) => ({
    updateOne: {
      filter: { student: student._id, course: courseId },
      update: {
        $setOnInsert: {
          student: student._id,
          course: courseId,
          status: 'active',
        },
      },
      upsert: true,
    },
  }));

  const result = await Enrollment.bulkWrite(ops, { ordered: false });
  return { upsertedCount: result.upsertedCount || 0 };
};
